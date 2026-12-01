// The lesson videos (wide + tall phone versions) as an install-time asset pack.
// Google Play caps the base app at 200 MB; this pack is installed together with the app,
// and its files show up as normal assets (assets/vids/<lesson>/...), so the app code is unchanged.
plugins {
    id("com.android.asset-pack")
}

assetPack {
    packName.set("vids_pack")
    dynamicDelivery {
        deliveryType.set("install-time")
    }
}
