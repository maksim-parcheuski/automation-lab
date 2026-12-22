"use strict";

function forecast(id,topic,title,intro,sample,options,why) {
  return {id,topic,title,intro,sample,options,predict:true,name:tr("Prediction"),hint:why,win:why};
}

function labPlanet(title,icon,guide,description,items,questions) {
  const project = items.at(-1);
  project.name = tr("Practice");
  project.immutable = true;
  return {
    title,icon,guide,description,items,example:project.discuss,
    exam:(a,b)=>questions(a,b).map(([code,value,why],index)=>[code,value,why ?? (index===2 ? project : items[index]).hint])
  };
}

const dataPlanets = [
  labPlanet(tr("Order records"),"◇","Working_with_objects",tr("Read nested fields and protect the original fixture."),[
    forecast("record-key","object",tr("The wrong column"),
      tr("An object stores named properties. Dot notation uses a literal name; brackets evaluate a key. Which price is read?"),
      'const row = {key: 7, price: 42};\nconst key = "price";\nreturn row[key];',[7,42,0],
      tr("Substitute the value of key before looking up the property.")),
    forecast("record-alias","object-copy",tr("A corrupted baseline"),
      tr("Assignment shares an object. Spreading {...source} copies only the first level. Predict the original quantity."),
      "const original = {item: {qty: 2}};\nconst draft = {...original};\ndraft.item.qty++;\nreturn original.item.qty;",[1,2,3],
      tr("The outer objects differ but the nested item is shared.")),
    {
      id:"record-edit",topic:"object-copy",title:tr("Pack one more"),
      intro:tr("Return a new order with item.qty increased by one. Preserve every other field and leave the input intact."),
      fn:"pack",starter:"function pack(order) {\n  const copy = {...order};\n  copy.item.qty++;\n  return copy;\n}",
      tests:[[{id:2,item:{qty:0,sku:"A"}},{id:2,item:{qty:1,sku:"A"}}],[{item:{qty:3},gift:true},{item:{qty:4},gift:true}]],
      extraCase:()=>{const qty = Math.floor(Math.random()*90);return [{item:{qty}},{item:{qty:qty+1}}];},
      hint:tr("Spread both levels. A later property overrides the earlier value."),
      win:tr("The baseline survives the edit."),
      discuss:tr("How could sharing a fixture make a test pass only when run alone?")
    }
  ],(a,b)=>[
    [`const r = {id:${a}, key:${b}};\nconst key = "id";\nreturn r[key];`,a],
    [`const x = {row:{n:${a}}};\nconst y = {...x};\ny.row.n = ${b};\nreturn x.row.n;`,b],
    [`return {...{n:${b}}, n:${a}}.n;`,a]
  ]),
  labPlanet(tr("Input cleanup"),"Aa","Numbers_and_strings",tr("Separate missing, blank and numeric fields."),[
    forecast("field-clean","string",tr("Invisible spaces"),
      tr("trim removes outer whitespace. String methods return new values. Does calling trim change the original length?"),
      'const raw = " QA ";\nraw.trim();\nreturn raw.length;',[2,3,4],
      tr("Read length on the returned string to measure the cleaned value.")),
    forecast("field-empty","type-conversions",tr("Free or missing?"),
      tr("Number converts empty or whitespace-only text to zero. Predict the converted quantity."),
      'return Number("  ");',[0,1,"NaN"],tr("Check for blank text before converting.")),
    {
      id:"field-parse",topic:"number",title:tr("Reject partial quantities"),
      intro:tr("Accept only nonblank strings that convert to a positive safe integer. Return that number or null. Number.isSafeInteger rejects fractions, NaN and unsafe integers."),
      fn:"quantity",starter:"function quantity(raw) {\n  return parseInt(raw, 10);\n}",
      tests:[[" 12 ",12],["004",4],["",null],["  ",null],["2kg",null],["2.1",null],["0",null],["-1",null],[3,null],[null,null],["9007199254740992",null]],
      extraCase:()=>{const n = 10+Math.floor(Math.random()*90);return [` ${n} `,n];},
      hint:tr("Check typeof first. Convert the whole string, then verify the integer and its sign."),
      win:tr("A numeric prefix no longer hides trailing junk."),
      discuss:tr("Should 1e2 be valid under this contract? How would a digits-only rule differ?")
    }
  ],(a,b)=>[
    [`return "  ${a}  ".trim().length + ${b};`,2+b],
    [`return Number(" ") + ${a};`,a],
    [`return Number.isSafeInteger(${b}.5) ? 0 : ${b};`,b]
  ]),
  labPlanet(tr("Cart pipelines"),"≡","Indexed_collections",tr("Select paid rows, transform them and total the result."),[
    forecast("cart-index","array",tr("Last shipment"),
      tr("Array positions start at zero. length counts entries. Predict the last ID."),
      "const ids = [12, 24, 36];\nreturn ids[ids.length - 1];",[12,24,36],
      tr("The last index is one less than the count.")),
    forecast("cart-map","array-methods",tr("Only the survivors"),
      tr("filter keeps elements whose callback returns true. map transforms each survivor. Predict the first resulting value."),
      "const prices = [2, 6, 9];\nreturn prices.filter(x => x > 5)\n  .map(x => x * 2)[0];",[4,12,18],
      tr("Filter first, then apply the transformation in order.")),
    {
      id:"cart-sum",topic:"array-methods",title:tr("Reconcile the till"),
      intro:tr("Sum price × qty only for paid rows. reduce((sum, value) => sum + value, 0) adds numbers starting at zero. An empty cart costs zero."),
      fn:"revenue",starter:"function revenue(rows) {\n  return rows.reduce((sum, row) => sum + row.price, 0);\n}",
      tests:[[[],0],[[{paid:true,price:4,qty:3},{paid:false,price:20,qty:1}],12],[[{paid:false,price:1,qty:5}],0],[[{paid:true,price:2,qty:2},{paid:true,price:3,qty:1}],7]],
      extraCase:()=>{const qty = 2+Math.floor(Math.random()*20);return [[{paid:true,price:7,qty}],7*qty];},
      hint:tr("Start the accumulator at zero and add only eligible line totals."),
      win:tr("Unpaid orders no longer inflate revenue."),
      discuss:tr("Which case distinguishes a sum of prices from a sum of line totals?")
    }
  ],(a,b)=>[
    [`const ids = [${a},${b}];\nreturn ids[ids.length-1];`,b],
    [`return [${b},${a}].filter(x=>x>=10).map(x=>x+1)[0];`,a+1],
    [`return [${a},${b}].reduce((s,x)=>s+x,0);`,a+b]
  ]),
  labPlanet(tr("Event ledger"),"◷","Keyed_collections",tr("Deduplicate events and compare timestamps across time zones."),[
    forecast("event-set","map-set",tr("Duplicate delivery"),
      tr("A Set stores unique values. A Map stores one value per key; set replaces an earlier value. Predict the combined sizes."),
      'const ids = new Set([1, 1, "1"]);\nconst log = new Map();\nlog.set("A", 2);\nlog.set("A", 3);\nreturn ids.size + log.size;',[2,3,4],
      tr("Repeated keys count once. Text and numeric IDs are distinct.")),
    forecast("event-time","date",tr("Two clocks"),
      tr("Date.parse gives milliseconds since the UTC epoch. Z means UTC. Subtract the offset to compare instants. How many minutes elapsed?"),
      'const start = Date.parse("2026-01-02T00:00:00+02:00");\nconst end = Date.parse("2026-01-01T22:15:00Z");\nreturn (end - start) / 60000;',[15,135,-105],
      tr("Normalize both timestamps to UTC before subtracting.")),
    {
      id:"event-count",topic:"map-set",title:tr("Count unique arrivals"),
      intro:tr("Count distinct IDs with at least one arrival at or after cutoff. Input contains ISO timestamps with offsets. for (const row of rows) visits each row. Use set.add(value)."),
      fn:"arrivals",starter:"function arrivals({cutoff, rows}) {\n  return rows.filter(r => r.at >= cutoff).length;\n}",
      tests:[[{cutoff:"2026-01-01T00:00Z",rows:[]},0],
        [{cutoff:"2026-01-01T00:00Z",rows:[{id:7,at:"2025-12-31T23:59Z"},{id:7,at:"2026-01-01T00:00Z"}]},1],
        [{cutoff:"2026-01-01T00:00Z",rows:[{id:1,at:"2026-01-01T02:00+02:00"},{id:1,at:"2026-01-01T00:01Z"},{id:2,at:"2026-01-01T01:00+02:00"}]},1],
        [{cutoff:"2026-01-01T00:00Z",rows:[{id:1,at:"2025-12-31T23:30-01:00"},{id:2,at:"2026-01-01T00:00Z"}]},2]],
      hint:tr("Filter by parsed time first, then count the size of a Set of IDs."),
      win:tr("Retries and time zones no longer distort the report."),
      discuss:tr("What goes wrong if you remove duplicates before checking timestamps?")
    }
  ],(a,b)=>[
    [`return new Set([${a},${a},${b}]).size + ${b};`,b+2],
    [`return (Date.parse("2026-01-01T02:${a}Z") - Date.parse("2026-01-01T04:00+02:00")) / 60000;`,a],
    [`return new Set([${a},${b},${b}].filter(n=>n>=10)).size * ${a};`,a]
  ]),
  labPlanet(tr("Order contract"),"{}","Working_with_objects",tr("Validate a JSON receipt without trusting its shape."),[
    forecast("receipt-json","json",tr("Lost in transit"),
      tr("JSON.stringify omits object properties whose value is undefined. JSON.parse reconstructs data. Object.keys lists the remaining own enumerable keys."),
      "const raw = JSON.stringify({id:7, note:undefined, fee:null});\nreturn Object.keys(JSON.parse(raw)).length;",[1,2,3],
      tr("null survives JSON serialization; an undefined property does not.")),
    forecast("receipt-path","optional-chaining",tr("Missing delivery"),
      tr("?. stops at null or undefined and yields undefined. ?? supplies a fallback. Which shipping cost survives?"),
      "const order = {delivery:{fee:0}};\nreturn order.delivery?.fee ?? 10;",[0,10,null],
      tr("Optional access protects a missing parent. Zero is a valid value.")),
    {
      id:"receipt-project",topic:"json",title:tr("Project · Audit a receipt"),
      intro:tr("Parse valid JSON. Return true only for a nonempty items array of rows with positive safe integer qty and nonnegative safe integer cents, whose sum of qty × cents equals a safe integer total. Reject missing or null rows. Use Array.isArray and every."),
      fn:"audit",starter:"function audit(raw) {\n  const order = JSON.parse(raw);\n  return order?.total >= 0;\n}",
      tests:[["null",false],["{}",false],['{"items":[],"total":0}',false],['{"items":{},"total":0}',false],['{"items":[null],"total":0}',false],
        ['{"items":[{"qty":1,"cents":10},{"qty":0,"cents":1}],"total":10}',false],
        ...[[1,0,0,true],[2,4,8,true],[0,4,0,false],[1,-1,-1,false],[1.5,4,6,false],[2,1.5,3,false],["2",4,8,false],[1,4,"4",false],[2,4,4,false],[2,4503599627370496,9007199254740992,false]]
          .map(([qty,cents,total,ok])=>[JSON.stringify({items:[{qty,cents}],total}),ok])],
      extraCase:()=>{const qty = 2+Math.floor(Math.random()*50);return [JSON.stringify({items:[{qty,cents:25},{qty:1,cents:5}],total:25*qty+5}),true];},
      hint:tr("Check the array and each row before multiplying. Compare the computed sum using ===."),
      win:tr("The receipt must now agree with its own line items."),
      discuss:tr("Which invalid receipt could pass a check that only compares totals?")
    }
  ],(a,b)=>[
    [`return JSON.parse(JSON.stringify({n:${a}})).n;`,a],
    [`const x = {};\nreturn x.item?.qty ?? ${b};`,b],
    [`return [{qty:${b},cents:${a}}].reduce((s,r)=>s+r.qty*r.cents,0);`,a*b]
  ])
];
