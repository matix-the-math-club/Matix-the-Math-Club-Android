#!/usr/bin/env python3
"""Puts the version that Google Play already has into production. Used by .github/workflows/google-play-production.yml.

  python3 tools/play_production.py look   show what is in production and check that the release would work; changes nothing
  python3 tools/play_production.py send   send this version to everyone (Google may review it first)

It never uploads a file: "Google Play (open testing)" uploads it first.
"""
import sys
from play_upload import call, read_notes, read_project, say, sign_in, stop


def main():
    if len(sys.argv) != 2 or sys.argv[1] not in ("look", "send"):
        sys.exit(__doc__)
    package, code, name = read_project()
    notes = read_notes(name)
    token = sign_in()
    app = f"/androidpublisher/v3/applications/{package}/edits"
    edit = None
    try:
        edit = call(token, "POST", app, {})["id"]
        old = call(token, "GET", f"{app}/{edit}/tracks/production").get("releases", [])
        for r in old:
            say(f"Production now: {r.get('name', '?')} ({', '.join(r.get('versionCodes', [])) or 'no file'}), {r['status']}")
        if any(r["status"] in ("inProgress", "halted") for r in old):
            stop("Production has a release that is only partly rolled out. Finish it in Play Console first.")
        top = max([int(c) for r in old if r["status"] == "completed" for c in r.get("versionCodes", [])], default=0)
        if code <= top:
            stop(f"Production already has {top}, and this is {code}.")
        have = [b["versionCode"] for b in call(token, "GET", f"{app}/{edit}/bundles").get("bundles", [])]
        if code not in have:
            stop(f"Google Play does not have {name} ({code}) yet. Wait for Google Play (open testing) to finish.")
        new = {"name": name, "versionCodes": [str(code)], "status": "completed",
               "releaseNotes": [{"language": "en-US", "text": notes}]}
        call(token, "PUT", f"{app}/{edit}/tracks/production", {"track": "production", "releases": [new]})
        call(token, "POST", f"{app}/{edit}:validate")
        if sys.argv[1] == "look":
            say(f"{name} ({code}) is ready for production. This was only a look: nothing was changed.")
            return
        # If something is already waiting for Google's review, stop instead of cancelling that review.
        call(token, "POST", f"{app}/{edit}:commit?changesInReviewBehavior=ERROR_IF_IN_REVIEW")
        edit = None
        say(f"**{name} ({code}) was sent to production, for everyone.** Google may review it first.")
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
