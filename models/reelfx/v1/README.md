Ball-and-player finder for the Labs feature "Zoom and ball trail in highlights" (iOS).
It runs on the phone; nothing about the game leaves it.

- ios/YoloxNano.mlmodelc: YOLOX-nano (Megvii, Apache License 2.0), the same weights as
  ../../circle/v1/yolox_nano.onnx, converted to Core ML (float32) with the box decoding
  built in. Output "boxes" [3549 x 6]: centre x, centre y, width, height (416 px input
  space), person score, sports-ball score. Input "images" [1,3,416,416] BGR 0-255,
  letterboxed with grey 114.
