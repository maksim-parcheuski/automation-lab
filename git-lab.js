"use strict";

addWorkshop({
  track:"git",title:"Git",icon:"⑂",badge:tr("PR author"),
  description:tr("From your first branch to a pull request"),
  guide:"https://git-scm.com/docs/",
  example:tr("Before you push, check your branch and review the staged changes. Keep logs and local settings out of the pull request."),
  items:[
    {
      topic:"git-start",name:tr("Copy"),title:tr("Clone the project"),doc:"git-clone",
      lesson:tr("Cloning gives you a local copy of the project and its history."),
      intro:tr("Your team already has a repository on the server. How do you get the files and their history onto your laptop?"),
      sample:tr("server: tests.git\nHistory: ●──●──●\nLaptop: empty"),
      options:["git init","git clone <URL>","git status"],answer:1,
      misses:[tr("git init creates a local repository without downloading the project."),"",tr("git status shows changes in an existing working tree.")],
      hint:tr("You need a copy of an existing repository, not a new one."),
      win:tr("git clone copies the repository and usually names the remote origin. The next missions simulate Git commands.")
    },
    {
      topic:"git-status",name:tr("Inspect"),title:tr("What changed?"),doc:"git-status",interact:gitBoard,
      lesson:tr("The working tree contains your current files. git status lists staged and unstaged changes."),
      intro:tr("Use the Git simulator to list the changes, then inspect the lines that changed. Leave the files as they are."),
      commands:["status","diff","diff --staged"],
      hint:tr("Run git status, then git diff without any flags. No changes are staged yet."),
      win:tr("git status gives you an overview. By default, git diff compares the working tree with the index, not the server.")
    },
    {
      topic:"git-stage",name:tr("Index"),title:tr("Stage only the test"),doc:"git-add",interact:gitBoard,
      lesson:tr("The index (staging area) holds the snapshot for your next commit."),
      intro:tr("Stage only test.js. Keep the personal notes in notes.txt out of the commit. Review the staged changes with git diff --staged."),
      commands:["add .","add test.js","restore --staged notes.txt","diff --staged"],
      hint:tr("If you staged everything, run git restore --staged notes.txt. Then review the staged changes again."),
      win:tr("Staging just test.js kept your notes local. Unstaging a file leaves your edits in the working tree.")
    },
    {
      topic:"git-snapshot",name:tr("Snapshot"),title:tr("Two edits to one test"),doc:"git-commit",interact:gitBoard,
      lesson:tr("If you edit a file after git add, the index still holds the version you staged."),
      intro:tr("The staged test expects 2, but the working copy expects 3. Commit the version that expects 3 without including your notes. If you already committed the older version, make a follow-up commit."),
      commands:["diff","diff --staged","add test.js",'commit -m "Fix count"'],
      hint:tr("Run git add test.js to update the staged snapshot, then commit it."),
      win:tr("The commit captured the staged snapshot, not every edit in the working tree. Nothing was sent to the server.")
    },
    {
      topic:"git-ignore",name:tr("Reports"),title:tr("Why does the report still appear in the diff?"),doc:"gitignore",
      lesson:tr("The rules in .gitignore apply to untracked files."),
      intro:tr("Stop tracking the generated report but keep it on your laptop. Its path is already in .gitignore."),
      sample:".gitignore: report.html\ngit status:\n  modified: report.html",
      options:[tr("Add the path to .gitignore"),tr("Delete the report from disk"),tr("git rm --cached report.html, then check and commit")],answer:2,
      misses:[tr("Git already tracks the report. Repeating the ignore rule won't help."),tr("You need to keep the local file.")],
      hint:tr("Remove the report from the index, not the working tree."),
      win:tr("Once you commit, Git stops tracking the report on this branch. Warn teammates that updating their copies may remove the previously tracked file.")
    },
    {
      topic:"git-branch",name:tr("Branch"),title:tr("Work on a separate branch"),doc:"git-switch",interact:gitBoard,
      lesson:tr("A branch points to a commit. git switch -c creates a branch and switches to it."),
      intro:tr("Create qa/cart from main, stage test.js and commit it on qa/cart. This simulator doesn't allow commits directly on main."),
      commands:["switch -c qa/cart","add test.js",'commit -m "Fix count"',"status"],
      hint:tr("Run git switch -c qa/cart. Check which branch HEAD points to, then stage and commit the test."),
      win:tr("main still points to the original commit. HEAD now points to qa/cart.")
    },
    {
      topic:"git-fetch",name:tr("Update"),title:tr("What did your teammates change?"),doc:"git-fetch",
      lesson:tr("git fetch updates remote-tracking branches without merging them into your current branch."),
      intro:tr("You're on qa/cart. How can you get the latest commits from the server into origin/main without changing qa/cart?"),
      sample:tr("main locally: A──B\nmain server-side: A──B──C\nqa/cart: A──B──D"),
      options:["git fetch origin","git pull origin main","git push origin qa/cart"],answer:0,
      misses:["",tr("git pull fetches changes and then tries to integrate them into your current branch."),tr("git push sends local commits to a remote repository.")],
      hint:tr("Download the updates without merging or rebasing."),
      win:tr("Run git log HEAD..origin/main to see the incoming commits. Your local main hasn't moved.")
    },
    {
      topic:"git-conflict",name:tr("Conflict"),title:tr("Keep both edits"),doc:"git-merge",
      lesson:tr("When resolving a conflict, check what each branch changed, remove the conflict markers and verify the result."),
      intro:tr("Your teammates localized the title. You added an item count check. Which version keeps both changes after the merge?"),
      sample:`<<<<<<< HEAD
checkTitle("Cart");
checkCount(2);
=======
checkTitle("${tr("Basket")}");
>>>>>>> origin/main`,
      options:[tr("Keep only HEAD"),tr("checkTitle(\"Basket\"); checkCount(2);"),tr("Keep only origin/main")],answer:1,
      misses:[tr("You would lose the localized title."),"",tr("You would lose the item count check.")],
      hint:tr("Keep both the new title and the item count check."),
      win:tr("Remove the conflict markers, run the tests and stage the resolved file with git add. Then run git merge --continue.")
    },
    {
      topic:"git-revert",name:tr("Undo"),title:tr("Get the build passing again"),doc:"git-revert",
      lesson:tr("git revert creates a new commit that reverses the changes made by an earlier commit."),
      intro:tr("The faulty commit is already on a shared branch. How can you undo it without rewriting history?"),
      sample:tr("A──B──C──D   main\n      ↑\n   faulty commit C (c31fb90)"),
      options:["git restore test.js","git switch -c fix","git revert c31fb90"],answer:2,
      misses:[tr("Restoring files in the working tree won't undo a published commit."),tr("Creating a branch doesn't change the files.")],
      hint:tr("Look for a command that records the reverse change in the commit history."),
      win:tr("git revert preserves history and your teammates' changes. Resolve any conflicts and test the result.")
    },
    {
      topic:"git-publish",name:tr("Final challenge"),title:tr("Submit the test for review"),doc:"git-push",interact:gitBoard,
      lesson:tr("git push publishes your branch. Open a pull request separately on your team's hosting platform."),
      intro:tr("Create qa/cart, stage only the test, review the staged changes, commit and push. The simulator won't change your files or contact a server."),
      commands:["status","switch -c qa/cart","add .","add test.js","restore --staged notes.txt","diff --staged",'commit -m "Fix count"',"push -u origin qa/cart"],
      hint:tr("switch -c → add test.js → diff --staged → commit → push. If your notes are staged, unstage them and review the changes again."),
      win:tr("You published the branch and kept your notes local. Open a pull request from qa/cart into main and include your test results.")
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
    return `${tr("Branch")}: ${state.branch}\n${tr("Staged")}: ${staged.join(", ") || "—"}\n${tr("Unstaged")}: ${unstaged.join(", ") || "—"}`;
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
    if (state.branch==="qa/cart") return tr("Branch qa/cart already exists.");
    state.branch = "qa/cart";
    return tr("Switched to qa/cart. Local edits have been preserved.");
  }
  if (command==="add ." || command==="add test.js" || command==="restore --staged notes.txt") {
    state.reviewed = false;
    if (command==="add .") Object.assign(index,files);
    else if (command==="add test.js") index["test.js"] = files["test.js"];
    else index["notes.txt"] = head["notes.txt"];
    return `${tr("Staged")}: ${changed(head,index).join(", ") || "—"}`;
  }
  if (command==='commit -m "Fix count"') {
    if (state.branch==="main") return tr("Switch to a separate branch before committing in this simulator.");
    if (!staged.length) return tr("No changes staged. Use git add first.");
    if (id==="git-publish" && !state.reviewed) return tr("Run git diff --staged to verify that only the test is staged.");
    Object.assign(head,index);
    state.commits++;
    state.reviewed = false;
    state.passed = id!=="git-publish" && ready;
    return `${tr("Commit")} ${state.commits}: ${text("test.js",head["test.js"])}${ready ? "" : tr("\nThe latest edits are still unstaged.")}`;
  }
  if (command==="push -u origin qa/cart") {
    if (state.branch!=="qa/cart" || !state.commits) return tr("First, create a commit on qa/cart.");
    state.published = state.passed = true;
    return tr("Updated origin/qa/cart. No pull request has been opened yet.");
  }
  throw new Error(`${tr("Unknown simulator command")}: ${command}`);
}

function gitBoard(game) {
  const state = gitState(game.id);
  const board = document.createElement("div");
  board.className = "repo";
  const log = document.createElement("pre");
  log.className = "snippet";
  log.setAttribute("aria-live","polite");
  log.textContent = tr("Select a command beside or below the board.");
  scene.append(board,log);
  function draw() {
    board.innerHTML = `<b>HEAD → ${state.branch}</b><span>main ●${state.branch==="main" ? "" : ` ── ${"● ".repeat(state.commits)}qa/cart`}</span>
      <table><thead><tr><th>${tr("File")}</th><th>${tr("Working tree")}</th><th>${tr("Index")}</th><th>HEAD</th></tr></thead>
      <tbody>${Object.keys(state.files).map(path=>`<tr><th>${path}</th>${[state.files,state.index,state.head].map(snapshot=>
        `<td class="${snapshot[path]!==state.head[path] ? "miss":""}">v${snapshot[path]}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
    $("trace").textContent = state.published ? tr("origin/qa/cart · published") : tr("v = file version · local only");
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
