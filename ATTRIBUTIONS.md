This project includes components from [shadcn/ui](https://ui.shadcn.com/) used under [MIT license](https://github.com/shadcn-ui/ui/blob/main/LICENSE.md).

The 3D character on the home page started from a mesh generated with Tripo from Raphaël Seiler's own account and was then reworked, rigged and animated in Blender. Raphaël confirmed on 2026-11-14 that he may use it.

The 3D character is rendered with [three.js](https://threejs.org/) used under [MIT license](https://github.com/mrdoob/three.js/blob/dev/LICENSE).

The glass of the menu pill and the switch pill follows the Liquid Glass recipe of [LiquidGlassSkill](https://github.com/stormaref/LiquidGlassSkill) by Aref Azizian, used under [MIT license](https://github.com/stormaref/LiquidGlassSkill/blob/main/LICENSE); its refraction layer was ported from the skill's Angular directive to a React hook (`src/app/components/shell/liquidGlass.ts`).

The refraction field in that file is a port of the fragment shader of [liquid-glass-js](https://github.com/dashersw/liquid-glass-js) by Armagan Amcalar, used under [MIT license](https://github.com/dashersw/liquid-glass-js/blob/main/LICENSE); the notice is kept at the top of the file.
