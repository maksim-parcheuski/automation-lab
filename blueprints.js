"use strict";

addWorkshop({
  title:tr("Builder"),icon:"⬡",badge:tr("Architect"),
  description:tr("Properties, prototypes and class inheritance"),
  guide:"Using_classes",example:tr("Create two page objects with different settings. Changing one shouldn't affect the state of the other."),
  items:[
    {
      topic:"property-descriptors",name:tr("Flags"),title:tr("The lost key"),fn:"keys",
      intro:tr("The id property exists but doesn't appear in Object.keys. Make it enumerable."),
      starter:`function keys(n) {
  const tile = {};
  Object.defineProperty(tile, "id", {
    value: n, enumerable: false
  });
  return Object.keys(tile);
}`,tests:[[0,["id"]],[3,["id"]]],
      hint:tr("Set enumerable to true. The writable flag controls assignment, not enumeration."),
      win:tr("Object.keys returns an object's own enumerable string keys.")
    },
    {
      topic:"property-accessors",name:tr("Getter"),title:tr("The frame's perimeter"),fn:"perimeter",
      intro:tr("The side length of a square frame can change. Fix the computed property so it always returns the current perimeter."),
      starter:`function perimeter(n) {
  const square = {
    side: 1,
    get border() { return this.side; }
  };
  square.side = n;
  return square.border;
}`,tests:[[1,4],[3,12],[0,0]],
      hint:tr("Return this.side * 4 in the getter. Reading the property calls the getter without parentheses."),
      win:tr("The getter calculates the perimeter on each read instead of storing a stale result.")
    },
    {
      topic:"prototype-inheritance",name:tr("Inheritance"),title:tr("Own or inherited?"),predict:true,
      intro:tr("The prototype's color is blue. The tile gets its own color, then loses it. What does reading the property return?"),
      sample:`const base = {color: "blue"};
const tile = Object.create(base);
tile.color = "gold";
delete tile.color;
return tile.color;`,options:["gold","blue",tr("no color")],
      hint:tr("delete removed only the tile's own property."),
      win:tr("When a property is missing, JavaScript looks up the prototype chain.")
    },
    {
      topic:"function-prototype",name:tr("Prototype"),title:tr("The first batch"),predict:true,
      intro:tr("The prototype was replaced after the first part was created. Which version does that part see?"),
      sample:`function Part() {}
Part.prototype.version = 1;
const first = new Part();
Part.prototype = {version: 2};
return first.version;`,options:[2,0,1],
      hint:tr("The first call to new linked the object to the original prototype."),
      win:tr("Replacing Part.prototype affects future instances. The first part keeps the original prototype.")
    },
    {
      topic:"native-prototypes",name:tr("Methods"),title:tr("Where does map come from?"),predict:true,
      intro:tr("Even an empty array has access to map. Is it an own property or an inherited method?"),
      sample:`const list = [];
return list.map === Array.prototype.map
  && !Object.hasOwn(list, "map");`,options:[false,true],
      hint:tr("An array does not need a separate copy of each method."),
      win:tr("The method comes from Array.prototype. Avoid changing a shared prototype for a single test.")
    },
    {
      topic:"prototype-methods",name:tr("Dictionary"),title:tr("A clean dictionary"),fn:"lookup",
      intro:tr("An empty dictionary should not find inherited keys such as toString. Create an object without a prototype."),
      starter:`function lookup(key) {
  const dict = {};
  dict.ok = 1;
  return key in dict;
}`,tests:[["ok",true],["toString",false],["constructor",false],["other",false]],
      hint:tr("Replace {} with Object.create(null)."),
      win:tr("A dictionary with no prototype inherits nothing from Object.prototype.")
    },
    {
      topic:"class",name:tr("Class"),title:tr("A separate counter"),fn:"ticks",
      intro:tr("The counter should start at the supplied number. Fix the constructor without changing tick()."),
      starter:`class Counter {
  constructor(start) { this.n = 0; }
  tick() { return ++this.n; }
}
function ticks(n) {
  return new Counter(n).tick();
}`,tests:[[0,1],[7,8],[-1,0]],
      hint:tr("Assign the start argument to this.n."),
      win:tr("The constructor initializes the instance's state. tick reads and updates it.")
    },
    {
      topic:"class-inheritance",name:"Super",title:tr("A faster counter"),fn:"next",
      intro:tr("The subclass should add two in total by building on the parent method's result. Fix one line in Fast."),
      starter:`class Base {
  tick(n) { return n + 1; }
}
class Fast extends Base {
  tick(n) { return super.tick(n); }
}
function next(n) { return new Fast().tick(n); }`,
      tests:[[0,2],[4,6]],hint:tr("Add one to the result of super.tick(n)."),
      win:tr("super.tick calls the parent implementation without calling Fast's method again.")
    },
    {
      topic:"static-properties-methods",name:tr("Static methods"),title:tr("An instance factory"),fn:"build",
      intro:tr("Call the static method on the class itself without creating an unnecessary instance."),
      starter:`class Tile {
  static make(id) { return {id}; }
}
function build(id) {
  return new Tile().make(id);
}`,tests:[[2,{id:2}],[0,{id:0}]],
      hint:tr("Call Tile.make(id)."),win:tr("The static method belongs to the class, not to its instances.")
    },
    {
      topic:"private-protected-properties-methods",name:tr("Private fields"),title:tr("Secret compartment"),predict:true,
      intro:tr("The vault has a private field #n. What will the method read after you assign to the public property n?"),
      sample:`class Vault {
  #n = 4;
  read() { return this.#n; }
}
const v = new Vault();
v.n = 9;
return v.read();`,options:[9,4,0],
      hint:tr("n and #n are separate fields."),win:tr("The class can access its private field. Assigning to v.n doesn't change #n.")
    },
    {
      topic:"extend-natives",name:tr("Array subclass"),title:tr("A smarter conveyor"),fn:"last",
      intro:tr("Fix the Array subclass. Its tail method should return the last element or null for an empty array. Preserve zero."),
      starter:`class Belt extends Array {
  tail() { return this.at(0) ?? null; }
}
function last(parts) {
  return Belt.from(parts).tail();
}`,tests:[[[3,0],0],[[1,2,3],3],[[],null]],
      hint:tr("An index of -1 tells at() to read the last element."),
      win:tr("Belt inherits Array.from and the at method, and adds its own tail method.")
    },
    {
      topic:"instanceof",name:tr("Type"),title:tr("Family tree"),predict:true,
      intro:tr("Is an electric motor also an instance of Engine?"),
      sample:`class Engine {}
class Electric extends Engine {}
const motor = new Electric();
return motor instanceof Engine;`,options:[true,false],
      hint:tr("Look for Engine.prototype in the motor's prototype chain."),
      win:tr("instanceof checks the prototype chain, not just the immediate prototype.")
    },
    {
      topic:"mixins",name:tr("Mixin"),title:tr("Add a voice"),fn:"speak",
      intro:tr("Copy the methods from the voice mixin so all Bot instances can use them. Leave the class unchanged."),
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
      hint:tr("Pass Bot.prototype as the first argument to Object.assign."),
      win:tr("All instances can access the method through the prototype. Here the mixin is an ordinary object with an enumerable method.")
    }
  ]
});
