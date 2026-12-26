#!/usr/bin/env python3
"""Sends the signed .aab to Google Play open testing. Used by .github/workflows/google-play.yml.

  python3 tools/play_upload.py check FILE.aab   only look at the file (no key needed)
  python3 tools/play_upload.py test  FILE.aab   also sign in to Google Play and read open testing; changes nothing
  python3 tools/play_upload.py draft FILE.aab   upload it as a draft; the owner sends it in Play Console
  python3 tools/play_upload.py auto  FILE.aab   the same as draft, but only when open testing doesn't have this versionCode
  python3 tools/play_upload.py send  FILE.aab   upload it and send it to open testing

It only ever touches open testing (the track "beta"), never production.
The Google key comes from the environment variable PLAY_SERVICE_ACCOUNT_JSON and is never printed.
"""
import base64, json, os, re, subprocess, sys, tempfile, time, zipfile
import urllib.error, urllib.parse, urllib.request

TRACK = "beta"  # Google's name for open testing
GOOGLE = os.environ.get("PLAY_API_ROOT", "https://androidpublisher.googleapis.com")
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")


def stop(text):
    print("::error::" + text)
    sys.exit(1)


def say(text):
    print(text)
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
            f.write(text + "\n\n")


def read_project():
    with open(os.path.join(ROOT, "app", "build.gradle.kts"), encoding="utf-8") as f:
        g = f.read()
    find = lambda p: re.search(p, g, re.M).group(1)
    return (find(r'^\s*applicationId = "([^"]+)"'), int(find(r"^\s*versionCode = (\d+)")),
            find(r'^\s*versionName = "([^"]+)"'))


def read_notes(name):
    """The text under "## <version>" in release-notes.md, with "- " turned into bullets."""
    with open(os.path.join(ROOT, "release-notes.md"), encoding="utf-8") as f:
        found = re.search(rf"^## {re.escape(name)}[ \t]*\n(.*?)(?=^## |\Z)", f.read(), re.M | re.S)
    if not found:
        stop(f'Write what is new in release-notes.md first, under the heading "## {name}".')
    text = re.sub(r"^[-*] ", "\u2022 ", found.group(1).strip(), flags=re.M)
    if not 0 < len(text) <= 500:
        stop(f"The notes for {name} in release-notes.md have {len(text)} letters. Google Play wants 1 to 500.")
    return text


def check_file(aab, package, code, name):
    with zipfile.ZipFile(aab) as z:
        files = z.namelist()
        manifest = z.read("base/manifest/AndroidManifest.xml")
    # The manifest inside an .aab is a protobuf: each attribute is its name, then field 3 with the value.
    def attribute(key):
        m = re.search(re.escape(key.encode()) + rb"\x1a(.)", manifest, re.S)
        return manifest[m.end():m.end() + m.group(1)[0]].decode() if m else None
    inside = (attribute("package"), attribute("versionCode"), attribute("versionName"))
    if inside != (package, str(code), name):
        stop(f"Wrong file: it is {inside}, but the code says {(package, str(code), name)}.")
    if not any(re.fullmatch(r"META-INF/[^/]+\.(RSA|EC|DSA)", f) for f in files):
        stop("The file is not signed.")
    videos = [f for f in files if f.startswith("vids_pack/assets/vids/") and f.endswith(".mp4")]
    if not videos:
        stop("The lesson videos are missing.")
    say(f"File: **{name} ({code})**, {os.path.getsize(aab) / 1e6:.0f} MB, signed, {len(videos)} videos inside.")


def b64(data):
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()


def sign_in():
    try:
        key = json.loads(os.environ.get("PLAY_SERVICE_ACCOUNT_JSON", ""))
        email, private, url = key["client_email"], key["private_key"], key["token_uri"]
    except (ValueError, KeyError, TypeError):
        stop("The secret PLAY_SERVICE_ACCOUNT_JSON is missing, or it is not the whole .json key file from Google.")
    now = int(time.time())
    claims = {"iss": email, "scope": "https://www.googleapis.com/auth/androidpublisher",
              "aud": url, "iat": now, "exp": now + 3600}
    body = b64(json.dumps({"alg": "RS256", "typ": "JWT"}).encode()) + "." + b64(json.dumps(claims).encode())
    fd, path = tempfile.mkstemp()  # only this user can read it
    try:
        with os.fdopen(fd, "w") as f:
            f.write(private)
        sig = subprocess.run(["openssl", "dgst", "-sha256", "-sign", path], input=body.encode(),
                             stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    finally:
        os.remove(path)
    if sig.returncode:
        stop("The private key inside PLAY_SERVICE_ACCOUNT_JSON does not work.")
    data = urllib.parse.urlencode({"grant_type": "urn:ietf:params:oauth:grant-type:jwt-bearer",
                                   "assertion": body + "." + b64(sig.stdout)}).encode()
    try:
        with urllib.request.urlopen(url, data, timeout=60) as r:
            token = json.load(r)["access_token"]
    except urllib.error.HTTPError as e:
        stop(f"Google did not accept the key ({e.code}). It may have been deleted.")
    print("::add-mask::" + token)
    return token


def call(token, method, path, body=None, upload=None, timeout=120):
    headers = {"Authorization": "Bearer " + token}
    data = None
    if upload:
        data = open(upload, "rb")
        headers.update({"Content-Type": "application/octet-stream", "Content-Length": str(os.path.getsize(upload))})
    elif body is not None:
        data = json.dumps(body).encode()
        headers["Content-Type"] = "application/json"
    elif method == "POST":
        data = b""
    try:
        with urllib.request.urlopen(urllib.request.Request(GOOGLE + path, data, headers, method=method),
                                    timeout=timeout) as r:
            text = r.read()
            return json.loads(text) if text else {}
    except urllib.error.HTTPError as e:
        try:
            why = json.load(e)["error"]["message"]
        except Exception:
            why = "no reason given"
        raise RuntimeError(f"Google Play said no ({e.code}): {why}")
    finally:
        if upload:
            data.close()


def main():
    if len(sys.argv) != 3 or sys.argv[1] not in ("check", "test", "draft", "auto", "send"):
        sys.exit(__doc__)
    mode, aab = sys.argv[1:]
    package, code, name = read_project()
    notes = read_notes(name)
    check_file(aab, package, code, name)
    if mode == "check":
        return
    token = sign_in()
    app = f"/androidpublisher/v3/applications/{package}/edits"
    edit = None
    try:
        # An "edit" is Google's draft of all changes. Nothing is real until the commit at the end.
        edit = call(token, "POST", app, {})["id"]
        old = call(token, "GET", f"{app}/{edit}/tracks/{TRACK}").get("releases", [])
        for r in old:
            say(f"Open testing now: {r.get('name', '?')} ({', '.join(r.get('versionCodes', [])) or 'no file'}), {r['status']}")
        top = max([int(c) for r in old for c in r.get("versionCodes", [])], default=0)
        if mode == "test":
            say("The key works. This was only a test: nothing was uploaded or changed.")
            if code <= top:
                say(f"Version {code} is already in open testing, so raise versionCode before the next upload.")
            return
        if mode == "auto":
            if code <= top:
                say(f"Nothing to do: open testing already has {top}, and this is {code}. "
                    "If you changed the app, raise versionCode in app/build.gradle.kts so Google Play gets the new one.")
                return
            mode = "draft"
        if code <= top:
            stop(f"Open testing already has {top}. Raise versionCode in app/build.gradle.kts first.")
        if any(r["status"] in ("inProgress", "halted") for r in old):
            stop("Open testing has a release that is only partly rolled out. Finish it in Play Console first.")
        print("Uploading...")
        got = call(token, "POST", f"/upload{app}/{edit}/bundles?uploadType=media",
                   upload=aab, timeout=1500)["versionCode"]
        if got != code:
            stop(f"Google Play read version {got}, not {code}.")
        new = {"name": name, "versionCodes": [str(code)], "status": "draft" if mode == "draft" else "completed",
               "releaseNotes": [{"language": "en-US", "text": notes}]}
        # With a draft, the version that testers have now stays.
        keep = [r for r in old if r["status"] == "completed"] if mode == "draft" else []
        call(token, "PUT", f"{app}/{edit}/tracks/{TRACK}", {"track": TRACK, "releases": [new] + keep})
        call(token, "POST", f"{app}/{edit}:validate")
        # If something is already waiting for Google's review, stop instead of cancelling that review.
        call(token, "POST", f"{app}/{edit}:commit?changesInReviewBehavior=ERROR_IF_IN_REVIEW")
        edit = None
        say(f"**{name} ({code}) is a draft in open testing.** Open Play Console to check it and send it."
            if mode == "draft" else f"**{name} ({code}) was sent to open testing.** Google may review it first.")
    except RuntimeError as e:
        stop(str(e))
    finally:
        if edit:
            try:
                call(token, "DELETE", f"{app}/{edit}")
            except Exception:
                pass  # Google throws unfinished edits away by itself


if __name__ == "__main__":
    main()
