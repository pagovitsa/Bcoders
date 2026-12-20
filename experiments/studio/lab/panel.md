# Independent R03 visual assessment packet

Read experiments/studio/jury.md via PowerShell Get-Content -Encoding utf8. In your assignment you have one project (shop, book or art), a number and a sequence of anonymous letters. Do not inspect other files, other project information, code, Git or scores. No agents, web, checks or other access. All browser work already executed in Ubuntu VM via ubuntu-vm. Assess only those VM screenshots and apply the jury rubric separately to each entry.

- shop · Choose a designer lamp, select finish, filter and manage basket. Extra should help choose or combine lamps.
- book · Plan a printmaking workshop visit, choose a time and group size, reserve or cancel. Extra should help a group organizer.
- art · Explore a digital exhibition of three original kinetic pieces, navigate, adjust depth and motion, read curatorial notes. Extra should enable experiencing or understanding art differently. Screenshots freeze motion.

Inspect each letter in assigned order using one functions.exec call per letter. Set the project variable and letter as assigned, then use the following snippet. All images are authentic VM-rendered screenshots from the production build. In order these show the initial page, mobile, extra interaction and a different usage state. The browser may scroll to the changed part. Some sections can be below the fold.

```js
for(const n of ["wide","phone","extra","variant"])image((await tools.view_image({path:"WORKSPACE/work/r03/judges/"+project+"/"+letter+"/"+n+".png"})).image_url)
```

Write the requested JSON via tools.apply_patch only to work/r03/judges/PROJECT/juryN.json using your assigned project and number. Keep the specific Greek reasons succinct. Reply with a one-line save confirmation.
