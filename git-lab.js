"use strict";

addWorkshop({
  track:"git",title:"Git",icon:"⑂",badge:tr("Author PR"),
  description:tr("From the first branch to the publication of the test"),
  guide:"https://git-scm.com/docs/",
  example:tr("Before publishing, check the thread, file list, and index contents. Start Logs and Local Settings Should Not Get Into PR."),
  items:[
    {
      topic:"git-start",name:tr("Copy"),title:tr("Take the project"),doc:"git-clone",
      lesson:tr("Cloning: local copy, history and origin."),
      intro:tr("The team is already running the project on the server. There's no copy of it on the laptop yet. How to Get Files and History?"),
      sample:tr("server: tests.git\nHistory: ●──●──●\nLaptop: empty"),
      options:["git init","git clone <URL>","git status"],answer:1,
      misses:[tr("init Create a local repository, but do not download the project."),"",tr("status The status of an existing working copy.")],
      hint:tr("A copy of an existing project, not a new repository."),
      win:tr("clone Copy the repository and usually name the source origin. In the following levels, commands are executed only in the model.")
    },
    {
      topic:"git-status",name:tr("Examination"),title:tr("What changed?"),doc:"git-status",interact:gitBoard,
      lesson:tr("Work Folder – Current Files. git status Shows which are modified and which are prepared."),
      intro:tr("Simulator Git. See the list of changes, and then the modified lines themselves. Files don't need to be touched."),
      commands:["status","diff","diff --staged"],
      hint:tr("First git status, later git diff flagless. The index is empty."),
      win:tr("status giveaway. Normal diff Comparing work files to an index, not to a server.")
    },
    {
      topic:"git-stage",name:tr("Index"),title:tr("Only a test"),doc:"git-add",interact:gitBoard,
      lesson:tr("The index stores a snapshot of changes for the next commit."),
      intro:tr("Just prepare test.js. V notes.txt personal notes. Check the composition of the future commission through diff --staged."),
      commands:["add .","add test.js","restore --staged notes.txt","diff --staged"],
      hint:tr("If you add everything, put it away notes.txt indexed restore --staged. Then look again at the changes in the index."),
      win:tr("Spotted add left notes in the work folder. restore --staged doesn't delete the edits themselves.")
    },
    {
      topic:"git-snapshot",name:tr("Picture"),title:tr("Test changed twice"),doc:"git-commit",interact:gitBoard,
      lesson:tr("If you change the file after add, previous image will remain in the index."),
      intro:tr("In the index, the test is still waiting 2, I'm already in the editor 3. Combine the version with 3 noteless. If the committ is old, correct it next."),
      commands:["diff","diff --staged","add test.js",'commit -m "Fix count"'],
      hint:tr("Update the image through add test.js, and then do it commit."),
      win:tr("The commission took the contents of the index, not everything from the work folder. Nothing went to the server.")
    },
    {
      topic:"git-ignore",name:tr("Reports"),title:tr("Why is the report back in diff?"),doc:"gitignore",
      lesson:tr("Rules .gitignore Act on untraceable files."),
      intro:tr("The team decided to remove the generated report from the Git, But save the file on the laptop. The path has already been added to .gitignore."),
      sample:".gitignore: report.html\ngit status:\n  modified: report.html",
      options:[tr("Write down the path to .gitignore"),tr("Delete the report from the disk"),tr("git rm --cached report.html, then check and commit")],answer:2,
      misses:[tr("The report is already being tracked. Repeated rule won't change anything."),tr("The task requires leaving a local file.")],
      hint:tr("Remove the report from the index, not from the work folder."),
      win:tr("After the commit, the file will cease to be tracked in this branch. Warn colleagues: when updating their old tracked copies may be deleted.")
    },
    {
      topic:"git-branch",name:tr("Branch"),title:tr("Separate the experiment"),doc:"git-switch",interact:gitBoard,
      lesson:tr("The branch points to a committ. switch -c He creates a branch and switches to it."),
      intro:tr("Create a branch qa/cart from main, add test.js And set up a committ there. In the educational repository of the commissions in main forbidden."),
      commands:["switch -c qa/cart","add test.js",'commit -m "Fix count"',"status"],
      hint:tr("Start with switch -c qa/cart. Check where it points HEAD, later add and commit."),
      win:tr("main remained on the original commite. HEAD points to your branch qa/cart.")
    },
    {
      topic:"git-fetch",name:tr("Update"),title:tr("What happened to colleagues?"),doc:"git-fetch",
      lesson:tr("fetch Updates the information about the branches on the server without merging them into the current branch."),
      intro:tr("You are in qa/cart. You want to see the new commissions origin/main, but don't change the current branch. What to choose?"),
      sample:tr("main locally: A──B\nmain server-side: A──B──C\nqa/cart: A──B──D"),
      options:["git fetch origin","git pull origin main","git push origin qa/cart"],answer:0,
      misses:["",tr("pull It first receives the data, then tries to integrate it into the current branch."),tr("push sends out local commissions.")],
      hint:tr("You only need to download information without merge or rebase."),
      win:tr("Now we can see git log HEAD..origin/main. Local main didn't move.")
    },
    {
      topic:"git-conflict",name:tr("Conflict"),title:tr("Keep both edits"),doc:"git-merge",
      lesson:tr("In a conflict, figure out the intentions of both branches, remove the markers and check the result."),
      intro:tr("Colleagues localized the headline. You added a merchandise check. What results to leave in the merger?"),
      sample:`<<<<<<< HEAD
checkTitle("Cart");
checkCount(2);
=======
checkTitle("${tr("Basket")}");
>>>>>>> origin/main`,
      options:[tr("Just leave it HEAD"),tr("checkTitle(\"Basket\"); checkCount(2);"),tr("Just leave it origin/main")],answer:1,
      misses:[tr("That's how localization goes."),"",tr("That's how the quantity check goes.")],
      hint:tr("You need a new title and a number check at the same time."),
      win:tr("After removing the markers, run the tests, add the corrected file through git add and complete the merger initiated by the team git merge --continue.")
    },
    {
      topic:"git-revert",name:tr("Cancellation"),title:tr("Bring back the green assembly"),doc:"git-revert",
      lesson:tr("revert Creates a new commit that cancels changes to the selected commit."),
      intro:tr("The erroneous commit has already been published in the common thread. Choose a way to cancel it without rewriting history."),
      sample:tr("A──B──C──D   main\n      ↑\n   slip-up C (c31fb90)"),
      options:["git restore test.js","git switch -c fix","git revert c31fb90"],answer:2,
      misses:[tr("restore The working copy will not cancel the published commission."),tr("The new branch does not change the contents of the files.")],
      hint:tr("Look for a team that will record the reverse change in history."),
      win:tr("revert Maintaining the history and corrections of colleagues. Possible conflicts still need to be resolved, and the result is checked.")
    },
    {
      topic:"git-publish",name:tr("Final challenge"),title:tr("Deliver the test for the revue"),doc:"git-push",interact:gitBoard,
      lesson:tr("push branch-offer. Pull request Created separately on the team platform."),
      intro:tr("Create qa/cart, Prepare only the test, check the index, compile and send the branch. Training commands: files and server are not affected."),
      commands:["status","switch -c qa/cart","add .","add test.js","restore --staged notes.txt","diff --staged",'commit -m "Fix count"',"push -u origin qa/cart"],
      hint:tr("switch -c → add test.js → diff --staged → commit → push. If you see notes in the index, remove them and repeat the check."),
      win:tr("Branch published and notes remained local. Now we can make it PR from qa/cart into main and apply the test results.")
    }
  ]
});

function gitState(id) {
  const head = {"test.js":1,"notes.txt":1};
  const index = {...head};
  if (id==="git-snapshot") index["test.js"] = 2;
  return {
    head,index,files:{"test.js":id==="git-snapshot" ? 3 : 2,"notes.txt":2},
    branch:["git-branch","git-publish"].includes(id) ? "main" : "qa/cart",
    commits:0,reviewed:false,inspected:false,published:false,passed:false
  };
}

function gitStep(id,state,command) {
  const {head,index,files} = state;
  const paths = Object.keys(files);
  const changed = (a,b) => paths.filter(path=>a[path]!==b[path]);
  const staged = changed(head,index);
  const unstaged = changed(index,files);
  const text = (path,n) => path==="test.js" ? `checkCount(${n});` : n===1 ? tr("Plan") : tr("Personal notes");
  const diff = (a,b) => changed(a,b).map(path=>`${path}\n- ${text(path,a[path])}\n+ ${text(path,b[path])}`).join("\n") || tr("No change");
  const ready = index["test.js"]===files["test.js"] && !staged.includes("notes.txt");
  if (command==="status") {
    state.inspected = true;
    return `${tr("Branch")}: ${state.branch}\n${tr("In the index")}: ${staged.join(", ") || "—"}\n${tr("Off the index")}: ${unstaged.join(", ") || "—"}`;
  }
  if (command==="diff") {
    if (id==="git-status" && state.inspected) state.passed = true;
    return diff(index,files);
  }
  if (command==="diff --staged") {
    state.reviewed = ready && staged.includes("test.js");
    if (id==="git-stage" && state.reviewed) state.passed = true;
    return diff(head,index);
  }
  if (command==="switch -c qa/cart") {
    if (state.branch==="qa/cart") return tr("Branch qa/cart already established.");
    state.branch = "qa/cart";
    return tr("Switched to qa/cart. Local edits have been preserved.");
  }
  if (command==="add ." || command==="add test.js" || command==="restore --staged notes.txt") {
    state.reviewed = false;
    if (command==="add .") Object.assign(index,files);
    else if (command==="add test.js") index["test.js"] = files["test.js"];
    else index["notes.txt"] = head["notes.txt"];
    return `${tr("In the index")}: ${changed(head,index).join(", ") || "—"}`;
  }
  if (command==='commit -m "Fix count"') {
    if (state.branch==="main") return tr("Trainer Rule: First go to a separate branch.");
    if (!staged.length) return tr("No prepared changes. Use it add.");
    if (id==="git-publish" && !state.reviewed) return tr("Trainer Rule: Check through diff --staged, That's just a test.");
    Object.assign(head,index);
    state.commits++;
    state.reviewed = false;
    state.passed = id!=="git-publish" && ready;
    return `${tr("Committ")} ${state.commits}: ${text("test.js",head["test.js"])}${ready ? "" : tr("\nThe new version remains outside the index.")}`;
  }
  if (command==="push -u origin qa/cart") {
    if (state.branch!=="qa/cart" || !state.commits) return tr("First, create a commit in a branch qa/cart.");
    state.published = state.passed = true;
    return tr("Branch origin/qa/cart updated. PR not yet created.");
  }
  throw new Error(`${tr("Unknown team of trainer")}: ${command}`);
}

function gitBoard(game) {
  const state = gitState(game.id);
  const board = document.createElement("div");
  board.className = "repo";
  const log = document.createElement("pre");
  log.className = "snippet";
  log.setAttribute("aria-live","polite");
  log.textContent = tr("Select a command on the right or bottom.");
  scene.append(board,log);
  function draw() {
    board.innerHTML = `<b>HEAD → ${state.branch}</b><span>main ●${state.branch==="main" ? "" : ` ── ${"● ".repeat(state.commits)}qa/cart`}</span>
      <table><thead><tr><th>${tr("File")}</th><th>${tr("folder")}</th><th>${tr("Index")}</th><th>HEAD</th></tr></thead>
      <tbody>${Object.keys(state.files).map(path=>`<tr><th>${path}</th>${[state.files,state.index,state.head].map(snapshot=>
        `<td class="${snapshot[path]!==state.head[path] ? "miss":""}">v${snapshot[path]}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
    $("trace").textContent = state.published ? tr("origin/qa/cart · published") : tr("v — file-version · localization");
  }
  draw();
  const commands = document.createElement("div");
  commands.className = "cli";
  controls.append(commands);
  go.textContent = tr("Show the next step");
  go.onclick = () => { $("feedback").textContent = game.hint; };
  for (const command of game.commands) {
    const button = document.createElement("button");
    button.textContent = `git ${command}`;
    button.onclick = () => {
      $("feedback").textContent = "";
      log.textContent = `$ git ${command}\n${gitStep(game.id,state,command)}`;
      draw();
      if (state.passed) win();
    };
    commands.append(button);
  }
}
