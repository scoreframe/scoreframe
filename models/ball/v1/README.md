Ball finder for the Labs feature "Ball trail in highlights" (Android and iOS).
It runs on the phone; nothing about the game leaves it.

- vballnet_v1a_seq9.onnx: VballNetV1a (seq 9, grayscale) by Alexander Sigatchov, MIT License
  (see LICENSE). Weights unchanged from huggingface.co/asigatchov/fast-volleyball-tracking
  (VballNetV1a_seq9_grayscale_gru_best.onnx, sha256 12b4d6a6...d112). Input "input"
  [1,9,288,512]: nine consecutive frames, grey 0-1. Output "heatmaps" [1,9,288,512]: the
  ball's likelihood in each frame.
- ios/VballNet.mlmodelc: the same weights converted to Core ML (float32, ML program); matches
  the ONNX output to 2e-5.
