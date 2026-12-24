# Upstream tools

These submodules pin the default-branch commits verified when the production layout was introduced. Each upstream has its own setup.

| Path | Default branch | Commit |
| --- | --- | --- |
| `external/manga-studio` | `main` | [`2ac3cf4e3d1a`](https://github.com/ahmet360/manga-studio/commit/2ac3cf4e3d1aaec7dd39ff44498e4e8a186733c4) |
| `external/comic-pipeline` | `main` | [`24a4d658a271`](https://github.com/adachi0130/comic-pipeline/commit/24a4d658a271199832344fa31e3668e1e9e0174e) |
| `external/open-pose-costume` | `main` | [`5e21404631e8`](https://github.com/hongye007/open-pose-costume/commit/5e21404631e81d16a6727db774afe5b36812f252) |
| `external/open-pose-costume-skill` | `main` | [`5004fbdb4248`](https://github.com/hongye007/open-pose-costume-skill/commit/5004fbdb42487cdfe95351b6a41ee11938b33a23) |
| `external/ComfyUI-PH3-Manga` | `main` | [`41ad375f58b4`](https://github.com/sepiablue-ai/ComfyUI-PH3-Manga/commit/41ad375f58b482da98389f4ad4fc363845f26bd1) |
| `external/poseify` | `main` | [`ad531c89ca6e`](https://github.com/iamtyroon/poseify/commit/ad531c89ca6e0f444a32d6ce31faa0427250de34) |
| `external/Spine-AI-Generator` | `main` | [`ad966c337919`](https://github.com/funsanity/Spine-AI-Generator/commit/ad966c337919dd9725a21de88463adb01226107a) |

Initialize the smaller tools together.

```sh
git submodule update --init --depth 1 -- external/manga-studio external/comic-pipeline external/open-pose-costume-skill external/poseify
```

Initialize the pose and costume reference library separately when needed. Its upstream reports about 2.5 GB of repository data, so allow for a large download and checkout.

```sh
git submodule update --init --depth 1 -- external/open-pose-costume
git submodule status
```

## Reference websites

- [GoodCase](https://goodcase.ai/) — visual reference and production inspiration for costume, composition, and scene planning.

To upgrade a tool, fetch its upstream branch inside the submodule, inspect the target commit, and check it out. Stage that submodule path in the parent repository and include the upstream revision in the pull request. Review each upstream's setup and asset terms before using its tools or reference materials.
