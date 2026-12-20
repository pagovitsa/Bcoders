# live · Συχνότητα

Single-day imaginary waterfront music festival. Help someone build a feasible personal evening across three stages. Build a striking, original music festival identity and visual artwork integrated with a fast working timetable. Six distinct Greek act names and styles of your invention. Clearly identify time, stage and title. Stages by id 0,1,2 are Προβλήτα, Θόλος, Κήπος. Order per id, in local time.

| Act | Stage | Start | End |
|---|---|---|---|
|0|0|18:00|18:40|
|1|1|18:30|19:00|
|2|2|18:50|19:30|
|3|0|19:30|20:00|
|4|2|19:30|20:10|
|5|1|20:10|21:00|

Filter via stage-0, stage-1, stage-2 and stage-all. Initially all, aria-pressed on active filter. Only matching "act-I" entries visible. Each contains button "pick-I" aria-pressed reflecting membership, add/remove. Can add in any order. Same stage needs 0 minutes between acts, different stages require 10 minutes, exactly 10 allowed. Overlap or too little time must reject the addition with meaningful Greek feedback at "conflict" and leave plan intact. Incompatible buttons remain clickable. Clear conflict on next successful change.

Always show chronological personal plan including entries hidden by filters, "count"=planned count, "minutes"=total music duration (exclude gaps), each planned row "slot-I" with a "drop-I" button. Persist only array of sorted unique feasible numeric act ids (chronological = ascending), default []. Reject corrupt or conflicting sets. Additional interaction should materially improve a festivalgoer's decisions.
