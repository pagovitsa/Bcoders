const paper = "#f6f0dc";
const blue = "#173aac";
const red = "#df492b";

const sun = (
  <g fill={red}>
    <path d="M47 196C45 114 114 41 199 42Q226 42 248 50
      C313 71 354 132 353 196Q351 258 309 302
      C284 329 242 348 197 347C115 348 46 278 47 196Z"/>
    <path d="M49 159Q66 77 159 45Q79 71 49 159M133 332Q191 361 255 338Q200 363 133 332
      M309 87Q349 127 355 185Q346 127 309 87"/>
    <g fill={paper}>
      <path d="M43 149L130 145L47 151M43 154L98 152L44 156M38 162L75 161L39 164
        M45 167L153 164L75 168L36 168M46 177L109 175L44 179M46 181L69 180L41 182
        M31 244L134 241L46 246M50 249L93 248L50 251M42 254L149 251L47 256
        M56 261L124 258L60 263M45 266L107 264L50 267M64 274L171 270L58 276
        M67 280L128 278L61 282M59 290L159 285L64 291M67 297L176 292L60 299
        M83 303L141 300L81 305M86 309L168 305L81 311M88 316L187 311L93 317
        M104 320L177 318L98 322M119 329L160 327L111 330M129 334L197 331L127 336"/>
      <path d="M223 74L325 68L323 71M267 79L347 74L351 76M244 88L333 84L333 87
        M313 94L345 91L344 93M275 105L354 99L348 103M308 108L335 107L340 109
        M267 225L360 221L361 224M306 232L360 230L354 232M313 239L355 237L357 240
        M292 255L354 251L354 254M311 264L349 262L343 265"/>
    </g>
    <path fill="none" stroke={paper} strokeWidth="1.5" strokeDasharray="1 9 2 4 19 7 3 8 8 13"
      d="M62 149Q74 107 109 81M52 202Q51 173 59 147M80 281Q90 300 116 315
        M137 328Q183 348 225 342M280 71Q327 95 341 152M341 236Q330 270 310 289
        M46 157L153 153M55 171L146 169M52 189L103 187M41 259L147 255
        M68 285L176 281M102 313L209 308M261 112L344 109M316 246L347 245"/>
  </g>
);

const swallow = (
  <g fill={blue}>
    {/* Far wing */}
    <path d="M120 189C140 159 123 119 146 84L149 77
      C182 39 254 18 311 6C293 18 262 33 240 48
      Q267 34 312 19Q292 37 248 60Q277 48 302 42
      Q285 57 239 79Q257 73 286 66Q268 82 230 96
      L265 88Q253 102 224 112L248 108Q242 119 223 125
      Q245 121 239 128L224 139Q249 134 229 150
      Q242 149 240 156L254 167Z"/>
    <g fill={paper}>
      <path d="M131 171Q148 139 142 122Q141 151 131 171
        M144 119Q164 65 260 27Q155 61 144 119
        M153 110Q190 61 237 42Q184 65 153 110
        M171 99Q213 67 276 39Q211 65 171 99
        M179 108Q229 76 274 57Q215 77 179 108
        M190 116Q224 95 257 81Q206 100 190 116
        M199 123L242 102Q211 112 199 123M201 132L232 117Q207 124 201 132
        M204 142L229 130Q210 136 204 142M208 152L228 142Q212 146 208 152"/>
      <path d="M148 152Q148 123 174 95Q151 128 148 152
        M151 163Q154 132 174 112Q155 140 151 163
        M157 165Q162 140 178 129Q164 145 157 165
        M167 160Q173 141 191 133Q175 144 167 160
        M181 159Q187 146 202 142L181 159M197 157L214 149L202 157"/>
      <path d="M166 107l8 -9 -5 9 -5 4M175 114l10 -9 -7 10 -7 4M180 125l13 -11 -9 11 -7 3
        M189 130l11 -7 -8 8 -6 2M200 135l7 -4 -5 5 -4 1"/>
    </g>
    {/* Diverging tail streamers */}
    <path d="M234 155Q290 151 332 123C367 103 421 62 450 16
      Q439 60 372 122L345 144L373 130Q364 142 339 154L355 150
      L343 161L370 159L361 165Q412 171 474 149
      Q422 183 331 187Q294 186 243 209Z"/>
    <path fill={paper} d="M272 160Q351 134 419 63Q344 133 272 160
      M298 159L357 132Q327 151 298 159M304 166L341 154L317 165
      M301 172L346 169L333 172M282 180Q371 181 436 165Q382 182 282 180"/>
    {/* Head, throat and breast */}
    <path d="M43 232L83 207Q95 178 125 178Q161 148 224 151L300 149
      L305 188C246 202 231 231 178 242Q148 250 114 232Q94 230 84 223Z"/>
    <path fill={paper} d="M108 225C136 231 134 194 176 184Q223 164 280 161
      L248 172L264 170L234 182L252 178Q211 198 205 219
      Q186 241 154 240Q130 238 108 225Z"/>
    <path d="M110 224Q139 227 144 204L158 194L150 207L170 192
      Q144 221 162 236Q126 239 110 224"/>
    <path fill={red} d="M85 214Q104 218 129 205Q113 237 85 214
      M83 205Q89 191 105 187L94 196L101 194Z"/>
    <path fill={paper} d="M55 228L90 214L84 218M94 205Q108 186 136 193L117 196
      L128 198Q116 200 109 205L99 207ZM123 183Q144 168 166 165L143 174L154 173Z"/>
    <circle cx="107" cy="201" r="6.8"/>
    <circle cx="105" cy="199" r="2" fill={paper}/>
    <path fill={paper} d="M129 200l17 -11 -6 7M132 190l19 -10 -10 8M153 184l17 -9 -8 6
      M161 171Q179 161 209 159L181 165L189 165M193 169L231 160L213 166
      M123 229l15 -4 -6 4M136 232l10 -5 -4 6"/>
    <path d="M157 220Q172 197 205 188L184 198L196 195M169 224l16 -15 -10 13
      M162 217l-6 7 1 -5M172 193l25 -13 -10 8M200 186l31 -11 -19 9"/>
    {/* Near wing */}
    <path d="M152 233Q186 192 245 184L266 193Q270 203 255 211
      Q277 208 271 219L269 223Q286 221 285 232L283 238
      Q302 235 299 248L296 253Q311 250 321 262L309 268
      Q335 267 348 279L326 282Q365 284 378 298L348 299
      Q388 305 401 318L361 316Q414 325 428 336Q410 340 360 334
      Q412 346 443 353Q425 359 355 352Q417 364 455 368
      C393 380 283 380 223 350Q191 335 175 291Q165 258 152 233Z"/>
    <g fill={paper}>
      <path d="M161 232Q179 227 189 209Q173 226 161 226
        M164 238Q189 222 208 216Q181 221 164 238M167 247Q181 233 207 226Q177 231 167 247
        M173 256Q187 241 207 238Q182 238 173 256
        M176 267Q195 250 210 250Q190 247 176 267M184 275Q194 263 215 260Q191 260 184 275
        M187 284Q204 271 220 270Q201 268 187 284M195 291Q214 280 228 280Q211 278 195 291
        M203 299Q224 289 239 291Q220 286 203 299"/>
      <path d="M191 207Q212 192 244 189L225 193L236 193
        M212 203l32 -5 -20 6M226 210l33 -5 -23 6M233 218l31 -3 -20 5
        M242 227l31 1 -29 2M247 238l31 1 -18 3M256 250l35 1 -24 3
        M265 261l39 0 -29 4M277 271l41 2 -26 3"/>
      <path d="M216 218l7 1 -9 3 -5 -1M224 227l10 0 -13 4 -8 -1
        M228 238l11 1 -12 3 -10 -1M235 248l12 2 -13 3 -10 -2
        M238 260l13 0 -10 4 -13 -1M251 270l12 2 -10 3 -13 -2
        M260 280l14 3 -13 2 -12 -3M273 290l17 4 -11 1 -15 -4"/>
      <path d="M278 281Q310 281 331 278Q320 282 290 285
        M282 292Q326 294 364 296Q324 298 295 296
        M288 303Q326 309 384 314Q328 312 304 309
        M289 313Q349 326 404 333Q329 327 307 320
        M280 322Q356 344 417 351Q335 343 296 330
        M266 329Q345 359 430 368Q321 355 283 339
        M247 334Q290 360 384 371Q280 361 247 334"/>
      <path d="M178 280Q207 337 260 354Q193 333 178 280
        M195 297Q227 335 267 346Q219 327 195 297
        M208 303l29 -4 -12 4 16 1M218 310l32 -2 -15 5M228 317l35 0 -26 4
        M243 325l25 0 -12 4M264 305l14 3 -12 1 -14 -5M246 296l12 3 -8 1 -10 -4"/>
    </g>
    <path fill="none" stroke={paper} strokeWidth="1.4" strokeDasharray="1 5 2 7 16 4 2 3"
      d="M148 92Q177 57 264 25M176 93L276 38M188 106L267 64M142 158L151 127
        M169 155L198 134M151 173L220 156M128 210L169 179M267 158L322 139
        M309 181L401 172M202 211L253 199M203 324L182 287M213 321Q268 369 360 370
        M300 328L395 348M301 312L389 328M314 297L358 298M234 266L288 282"/>
  </g>
);

const flock = [
  "translate(45 62) rotate(-17)",
  "translate(17 94) rotate(13) scale(.72)",
  "translate(90 34) rotate(-11) scale(.63)",
  "translate(12 45) rotate(-8) scale(.46)",
];

export function Press({slot, size}: {slot: number; size: number}) {
  const offset = ["-8 9", "-1 -16", "14 9", "22 -16"][slot];
  return (
    <svg viewBox="0 0 480 400" width="100%" role="img"
      aria-label="Δίχρωμο χαρακτικό. Ένα μπλε χελιδόνι με ψαλιδωτή ουρά βουτά μπροστά στον κόκκινο ήλιο."
      style={{display: "block", height: "auto"}}>
      <g transform={`translate(${offset})`}>{sun}</g>
      {swallow}
      {flock.slice(0, size).map(position => (
        <path key={position} transform={position} fill={blue}
          d="M0 0Q15 0 22 10Q27 0 46 -3Q29 4 25 14L30 19L22 16L17 20L19 14Q14 5 0 0"/>
      ))}
      <g fill="none" strokeWidth="1.5">
        <path stroke={blue} d="M7 16H27M17 6V26M453 384H473M463 374V394"/>
        <circle stroke={red} cx="18" cy="15" r="5"/>
        <circle stroke={red} cx="462" cy="385" r="5"/>
      </g>
    </svg>
  );
}

const times = ["Σάβ. 12/6 · 10:00", "Σάβ. 12/6 · 14:00", "Κυρ. 13/6 · 10:00", "Κυρ. 13/6 · 14:00"];

function groupsText(count: number, size: number) {
  if (size === 1) return count === 1 ? "1 άτομο" : `${count} άτομα`;
  return `${count} ${count === 1 ? "ομάδα" : "ομάδες"}`;
}

export function Allocation({left, size}: {left: number[]; size: number}) {
  const rows = left.map(free => ({
    free, groups: Math.floor(free / size), rest: free % size,
  }));
  const total = rows.reduce((sum, row) => sum + row.groups, 0);
  const spare = rows.reduce((sum, row) => sum + row.rest, 0);
  const smallestFit = Math.min(...left.filter(free => free >= size));
  const suggested = left.indexOf(smallestFit);

  return (
    <section className="press-plan" data-testid="benefit" aria-label="Προβολή διαθέσιμων θέσεων">
      <style>{`
        .press-plan {
          color: #19243a;
          font-size: .875rem;
          line-height: 1.45;
          font-variant-numeric: tabular-nums;
          padding-block: 1rem;
        }
        .press-plan strong { color: ${blue}; font-size: 1.125rem; }
        .press-plan dl { margin: .75rem 0 0; }
        .press-plan dt, .press-plan dd {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: .25rem .5rem;
          margin: 0;
        }
        .press-plan dt { padding-top: .5rem; border-top: 1px solid #19243a44; }
        .press-plan dd { padding-bottom: .5rem; }
        .press-plan .press-blocks { display: flex; gap: .375rem; }
        .press-plan .press-blocks span { display: flex; gap: 2px; padding: 3px; background: ${blue}; }
        .press-plan .press-blocks i { width: 7px; height: 9px; background: ${paper}; }
        .press-plan .press-blocks > i { border: 2px solid ${red}; padding: 1px; box-sizing: content-box; }
      `}</style>
      <div>Εκτίμηση για {size === 1 ? "ατομικές συμμετοχές" : `ομάδες των ${size} ατόμων`}</div>
      <div aria-live="polite">
        <strong>{total > 0
          ? `${total === 1 ? "Χωρά" : "Χωρούν"} ακόμη ${groupsText(total, size)}`
          : "Δεν υπάρχει ώρα με αρκετές θέσεις."}</strong>
        {size > 1 && <div>
          {spare === 1 ? "Μένει 1 θέση" : `Μένουν ${spare} θέσεις`} εκτός ομάδων.
        </div>}
        {suggested >= 0 && <div>
          <b>{times[suggested]}</b> · {smallestFit === size
            ? "Με μία κράτηση συμπληρώνεται το τμήμα."
            : "Εδώ μένουν τα λιγότερα κενά μετά από μία κράτηση."}
        </div>}
      </div>
      <dl>
        {rows.map(({free, groups, rest}, index) => (
          <div key={times[index]}>
            <dt>
              <b>{times[index]}</b>
              {free === 1 ? "1 ελεύθερη θέση" : `${free} ελεύθερες θέσεις`}
            </dt>
            <dd>
              <span>{groupsText(groups, size)}{size > 1 && ` · υπόλοιπο ${rest}`}</span>
              <span className="press-blocks" aria-hidden="true">
                {free === 0 ? "—" : null}
                {Array.from({length: groups}, (_, group) => (
                  <span key={group}>
                    {Array.from({length: size}, (_, seat) => <i key={seat}/>)}
                  </span>
                ))}
                {Array.from({length: rest}, (_, seat) => <i key={seat}/>)}
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
