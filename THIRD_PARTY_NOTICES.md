# Background removal

The optional background removal engine is @imgly/background-removal 1.7.0,
by IMG.LY, distributed under GNU Affero General Public License v3.0.

- Upstream source and license: https://github.com/imgly/background-removal-js
- Application source: https://github.com/tx-163/fanfan-today
- Application integration: improvements.js (deployed as improvements.js)

Model and runtime resources are loaded from the engine's configured public
asset host. Photos are processed on the device, not uploaded for inference.
Initial model downloads depend on the user's network and device. The fast
model trades some boundary detail for a smaller download; the fine model
uses more memory and compute. Crop and manual edge repair remain available.
