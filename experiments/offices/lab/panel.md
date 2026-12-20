# R04 · Independent jury

Read only experiments/offices/jury.md via Get-Content -Encoding utf8 and the 20 screenshots listed here. Each project has five anonymous entries. Study each letter in assigned order using one functions.exec call per letter. Replace WORKSPACE with your absolute working directory using forward slashes. Set the project variable and letter as assigned. No reading code, other directories, Git, other scores or plans. All checks/browser activity are centralized on Ubuntu VM via $ubuntu-vm. You do not need to access VM directly. No additional tools, web or subagents.

- live · Build a feasible evening at a music festival given overlaps and walks. Compare empty state and an evening with two selections.
- tile · Design a ceramic tile, use symmetry and see its repeat. Compare starter and edited pattern.
- flow · Compare visitor data at a museum network. Compare the full network week with two museums at the weekend.

Screenshots are real browser renders from the Ubuntu VM, in order desktop 1440, phone 390, bonus interaction with initial state and bonus with changed state. Screens may scroll to the changed part. Do not penalize content simply for being offscreen. Withhold judgments about unseen states.

```js
for(const n of ["wide","phone","extra","variant"])image((await tools.view_image({path:"WORKSPACE/work/r04/panel/"+project+"/"+letter+"/"+n+".png"})).image_url)
```

Write one JSON file via apply_patch at work/r04/panel/PROJECT/juryN.json (substitute project and your panel number). Use exactly the assigned single letters as keys and the format in jury.md. Concise Greek reasons with evidence on all six criteria per entry, 6–18 words each. Address the biggest concrete limitation in risk. Do not invent details. Reply only saved or error.
