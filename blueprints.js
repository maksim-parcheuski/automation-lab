"use strict";

addWorkshop({
  title:tr("Builder"),icon:"⬡",badge:tr("Architect"),
  description:tr("Properties, Prototypes and Class Inheritance"),
  guide:"Using_classes",example:tr("Check two instances of a page with different parameters. Changing the first should not change the second state."),
  items:[
    {
      topic:"property-descriptors",name:tr("Flags"),title:tr("The lost key"),fn:"keys",
      intro:tr("Properties id exists, but does not fall into Object.keys. Include the listing flag."),
      starter:`function keys(n) {
  const tile = {};
  Object.defineProperty(tile, "id", {
    value: n, enumerable: false
  });
  return Object.keys(tile);
}`,tests:[[0,["id"]],[3,["id"]]],
      hint:tr("Change enumerable on true. Flag writable is responsible for recording, not listing."),
      win:tr("Object.keys Shows your own listed string keys.")
    },
    {
      topic:"property-accessors",name:tr("getter"),title:tr("Length of frame"),fn:"perimeter",
      intro:tr("The square frame has changed sides. Fix the computed property so that it always returns the perimeter."),
      starter:`function perimeter(n) {
  const square = {
    side: 1,
    get border() { return this.side; }
  };
  square.side = n;
  return square.border;
}`,tests:[[1,4],[3,12],[0,0]],
      hint:tr("In the getter, return this.side * 4. Getter is summoned when reading without brackets."),
      win:tr("Getter calculates the result with each call, rather than keeping an outdated value.")
    },
    {
      topic:"prototype-inheritance",name:tr("The heir"),title:tr("Own or inherited?"),predict:true,
      intro:tr("The base color is blue. The copy gets its own color, then it's removed. What a read?"),
      sample:`const base = {color: "blue"};
const tile = Object.create(base);
tile.color = "gold";
delete tile.color;
return tile.color;`,options:["gold","blue",tr("no color")],
      hint:tr("delete He only removed the property of himself tile."),
      win:tr("If there is no property, the search continues in the prototype chain.")
    },
    {
      topic:"function-prototype",name:tr("Template"),title:tr("Old print run"),predict:true,
      intro:tr("The pattern was replaced after the release of the first detail. Which version does the first one see?"),
      sample:`function Part() {}
Part.prototype.version = 1;
const first = new Part();
Part.prototype = {version: 2};
return first.version;`,options:[2,0,1],
      hint:tr("Primary new The object received a link to the previous template."),
      win:tr("Replacement Part.prototype influences future copies. The first part has the old prototype.")
    },
    {
      topic:"native-prototypes",name:tr("Methods"),title:tr("Where did it come from map?"),predict:true,
      intro:tr("The empty array already knows how to call map. It is his own property or method of prototype?"),
      sample:`const list = [];
return list.map === Array.prototype.map
  && !Object.hasOwn(list, "map");`,options:[false,true],
      hint:tr("An array does not need a separate copy of each method."),
      win:tr("The method found in Array.prototype. Changing a common prototype for a single test is not worth it.")
    },
    {
      topic:"prototype-methods",name:tr("Dictionary"),title:tr("A clean dictionary"),fn:"lookup",
      intro:tr("An empty dictionary should not find inherited keys such as toString. Create an object without a prototype."),
      starter:`function lookup(key) {
  const dict = {};
  dict.ok = 1;
  return key in dict;
}`,tests:[["ok",true],["toString",false],["constructor",false],["other",false]],
      hint:tr("Replace {} on Object.create(null)."),
      win:tr("A dictionary without a prototype has no inherited properties Object.prototype.")
    },
    {
      topic:"class",name:tr("Class class"),title:tr("Personal meter"),fn:"ticks",
      intro:tr("The counter must begin with the transferred number. Fix the designer without changing it tick()."),
      starter:`class Counter {
  constructor(start) { this.n = 0; }
  tick() { return ++this.n; }
}
function ticks(n) {
  return new Counter(n).tick();
}`,tests:[[0,1],[7,8],[-1,0]],
      hint:tr("Write down the argument start into this.n."),
      win:tr("The constructor initializes the state of the instance. tick reads and changes it.")
    },
    {
      topic:"class-inheritance",name:"Super",title:tr("Reinforced counter"),fn:"next",
      intro:tr("The child class must add two using the result of the parental method. Correct the single line in Fast."),
      starter:`class Base {
  tick(n) { return n + 1; }
}
class Fast extends Base {
  tick(n) { return super.tick(n); }
}
function next(n) { return new Fast().tick(n); }`,
      tests:[[0,2],[4,6]],hint:tr("To the end super.tick(n) add another."),
      win:tr("super.tick Causes parental implementation without causing the method to be repeated Fast.")
    },
    {
      topic:"static-properties-methods",name:tr("Statics"),title:tr("Copy factory"),fn:"build",
      intro:tr("The static method is called through the class itself. Remove the unnecessary creation of a copy."),
      starter:`class Tile {
  static make(id) { return {id}; }
}
function build(id) {
  return new Tile().make(id);
}`,tests:[[2,{id:2}],[0,{id:0}]],
      hint:tr("Turn to Tile.make(id)."),win:tr("The static method belongs to the class, not to its instances.")
    },
    {
      topic:"private-protected-properties-methods",name:tr("safe"),title:tr("Secret compartment"),predict:true,
      intro:tr("The meter has a private field #n. What the method will read after recording the usual property n?"),
      sample:`class Vault {
  #n = 4;
  read() { return this.#n; }
}
const v = new Vault();
v.n = 9;
return v.read();`,options:[9,4,0],
      hint:tr("n and #n — field."),win:tr("Private field available for class code. Recording v.n doesn't change #n.")
    },
    {
      topic:"extend-natives",name:tr("Massive"),title:tr("Smart tape"),fn:"last",
      intro:tr("Fix the expansion Array. Method tail must be given the last element, or null blank-ribbon. Don't lose zero."),
      starter:`class Belt extends Array {
  tail() { return this.at(0) ?? null; }
}
function last(parts) {
  return Belt.from(parts).tail();
}`,tests:[[[3,0],0],[[1,2,3],3],[[],null]],
      hint:tr("Negative index -1 for at signify."),
      win:tr("Belt inherited Array.from and at, But I got my own method tail.")
    },
    {
      topic:"instanceof",name:tr("Type"),title:tr("Family tree"),predict:true,
      intro:tr("Is an electric motor considered a normal motor at the same time?"),
      sample:`class Engine {}
class Electric extends Engine {}
const motor = new Electric();
return motor instanceof Engine;`,options:[true,false],
      hint:tr("See if he meets Engine.prototype prototype-chain motor."),
      win:tr("instanceof Not only does the next prototype take into account.")
    },
    {
      topic:"mixins",name:tr("Module"),title:tr("Add a voice"),fn:"speak",
      intro:tr("Copy impurity methods voice where all the copies will see them Bot. Don't change the class."),
      starter:`function speak(name) {
  class Bot {}
  const voice = {
    say() { return this.name; }
  };
  Object.assign(Bot, voice);
  const bot = new Bot();
  bot.name = name;
  return bot.say();
}`,tests:[["X","X"],["Zero","Zero"]],
      hint:tr("Pass it on Bot.prototype first-hand Object.assign."),
      win:tr("Method added to prototype instances. In this problem, an impurity is an ordinary object with a listed method.")
    }
  ]
});
