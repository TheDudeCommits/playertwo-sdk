---
name: playertwo-assets
description: Get models, textures, sounds and pictures into a game so they match and stay small. Covers generating and sourcing, licences, one trial before a batch, clean-up, scale, sizes, atlases, and keeping one style across tools. Use when generating or downloading assets, when imported models are the wrong size, float, look mismatched or are too heavy, or when deciding what may legally ship.
license: MIT
---

# Assets

Getting one good asset is easy. Getting fifty that belong together is the work. Decide the rules first, prove them on
one, then make the rest.

## 1. Write the asset sheet before you make anything

One page that every tool, person and agent follows:

- **Scale:** 1 unit is 1 m. The hero is 1.8 m, a door 2.1 m, a table 0.75 m.
- **Origin:** at the feet, in the middle. Facing +Z, up +Y (glTF's own way).
- **Budget** for each kind: triangles, texture size, materials.
- **Texture density:** how many pixels of texture a metre of surface gets. One number for the world, double for the
  hero.
- **Palette and finish:** the colours, how shiny, how worn, line or no line.
- **Three pictures** that show the style from the gameplay camera, and one that shows what it is not.

Budgets to start from, for a third-person game in the browser:

| Kind | Triangles | Colour texture | Draws |
| --- | --- | --- | --- |
| Hero | 15,000 to 30,000 | 2048 | 1 to 3 |
| Enemy, several at once | 5,000 to 12,000 | 1024 | 1 |
| Prop you can touch | 500 to 3,000 | 512, or a shared atlas | 1, instanced |
| Background | under 500 | shared atlas | merged |

## 2. One trial before a batch

Take the hardest single asset all the way into the game: made, cleaned, scaled, animated, lit, seen from the gameplay
camera, beside something you already like. Only then order the others.

- Set a limit first: how many tries, how much money. Write down what each try cost.
- If three tries fail in the same way, the method is wrong, not the wording. Change the tool, the input picture or the
  kind of asset.
- Keep the exact input (prompt, picture, settings, seed) beside every result you keep. You will need the fourth chair in
  March.

**Usual mistake:** forty models in one night, all with the same fault.

## 3. Where to get them

| Source | Good for | Watch for |
| --- | --- | --- |
| Make it in code | crates, rocks, walls, simple plants | looks bare without baked shade: see `playertwo-style-lowpoly` |
| CC0 libraries (Poly Haven, ambientCG, Kenney, Quaternius) | surfaces, skies, common props | everyone has them: change colour and wear |
| Generated 3D | unusual props, statues, creatures | dense meshes, baked-in light, unusable hands |
| Generated pictures | textures, icons, portraits, skies | repeats, false lettering, look-alikes of known characters |
| Bought packs | a whole set in one style | the licence; other games with the same pack |
| An artist | the hero, faces, what the player holds | time: brief them with the asset sheet |

Things the player looks at all the time (their own hands, weapon, vehicle, the hero's face) deserve the most work.
Generated models are weakest exactly there.

### Licences

**If you can't show where a file came from and what its licence allows, it doesn't ship.** Keep one table in the
repository: file, source address, author, licence, date, what you changed. Details, including generated work and fonts,
are in [references/licences.md](references/licences.md).

## 4. Generated models

- **Give it a picture, not a wish.** Make a clean front view first: one object, even light, plain background, no strong
  shadow. Baked-in shadows can't be lit again.
- **Several views only if they agree.** We gave a tool a front and a side view that were drawn separately. The arms
  didn't match, and it built a third arm. One good front view was better.
- **People:** ask for arms slightly away from the body, fingers apart, no loose cloth. Weapons and hats are separate
  models.
- **Ask for the right size of mesh** if the tool offers it. A dense mesh cut down afterwards loses its edge loops, and
  joints fold badly.
- **Every generated rig is different.** Bone names, lengths and rest poses vary from one body to the next. Fit clips to
  each body and look at the elbows, knees and feet of each one. Never assume the second works because the first did.
- **For generated motion,** describe the body ("weight on the back foot, the right hand travels from the hip to chin
  height") instead of a style ("cool fighting move").

## 5. Clean-up, every time

```sh
node helpers/glb-report.mjs hero.glb crate.glb
```

It prints triangles, draws, materials, bones, pictures and the size in metres, and warns about what is out of bounds.
Then, by eye, from the gameplay camera:

1. **Scale and origin.** Next to a 1.8 m figure. Lowest point at 0 for what stands on the ground; at the grip for what
   is held.
2. **Where it is drawn, not where it is.** One of our bodies stood almost a metre from the point the game used for it.
   Draw the hit shape over the model once.
3. **Normals.** Smooth where it is round, hard where it is cut. Dark patches mean flipped faces.
4. **Materials.** One is best. Metal is metal or it isn't: values between 0.2 and 0.8 look like neither.
5. **Hidden parts.** Remove faces nobody can see, and inner layers.
6. **A simple shape for collision,** made for the purpose. Never the visible mesh.

## 6. One style from many tools

Assets from different places differ in three ways: density of detail, contrast and finish. Fix all three on every file,
by the same script:

- **Colour:** move each texture toward the game's palette. Even a 30% shift to the shared shade and light colours joins
  a set.
- **Contrast:** bring the lightest and darkest tenth of each colour texture to the same two values.
- **Roughness:** a narrow range for each material, the same for all models: skin, cloth, wood, painted metal, bare
  metal.
- **Density:** scale the UVs until a metre of surface gets the number of pixels in your sheet.

Then put ten of them in a row in the game's own light. The one your eye goes to is the one that doesn't belong.

Give repeats some life: a random turn, 5 to 10% in size, a small shift in tint. Three rocks with that look like thirty.

## 7. Pictures and textures

- Sizes are powers of two, square if you can. 2048 only for what fills the screen; most props need 512 or less.
- **What counts on the graphics chip is the unpacked size.** A 300 kB file of 2048 by 2048 takes about 22 MB there with
  its smaller copies. Three of those on one shield is 67 MB, whatever the file size says.
- **Colour maps are sRGB. Normal, roughness and height maps are linear.** The wrong setting makes metal look like chalk.
- **Atlases:** put small props on one sheet and they can be drawn together. Leave 4 to 8 pixels of the edge colour
  around each piece, or neighbours bleed in at a distance.
- **Compressed textures (KTX2)** stay small on the chip. Look at patterned and coloured tiles afterwards: strong
  compression turned some of ours grey. Keep normal maps in the better mode or as WebP.
- Decode large pictures off the main thread. A big PNG or sky picture stopped our game for 0.2 to 0.3 s.

On PlayerTwo, `shrink` does the safe part on your built folder: pictures to WebP with sizes capped, and with `--meshopt`
packed geometry ([shrink](https://playertwo.plus/docs/hosting#shrink)):

```sh
node p2.mjs shrink dist                 # says what it would save, changes nothing
node p2.mjs shrink dist --write         # on the build, never on your sources
```

On 39 models from our own games it saved 16% with nothing changed in the game and 38% with `--meshopt`.

## 8. Sound files

Trim the silence in front: 30 ms of it is 30 ms of lag on every shot. Save short sounds as 48 kHz mono, music as stereo
Opus at 96 to 128 kbit/s, with AAC for older Safari. Three to five takes of anything heard often. Mixing is in
`playertwo-audio`.

## 9. What a build should weigh

A phone player sees the download size before they press Play when a build is over 50 MB ([build
size](https://playertwo.plus/docs#dev-build-size)). Load what the first minutes need, then the rest while they play.

## Check

- [ ] Every shipped file is in the sources table with a licence that allows it.
- [ ] `glb-report.mjs` has no warning you can't explain.
- [ ] Ten assets in a row in the game's light: none stands out by accident.
- [ ] No texture larger than it ever appears on screen at the largest setting.
- [ ] The trial asset still looks right beside the last one made.
