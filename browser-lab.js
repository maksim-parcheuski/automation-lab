"use strict";

addWorkshop({
  track:"browser",title:tr("Browser and Playwright"),icon:"▣",badge:tr("Browser pilot"),
  description:tr("What to Automate Through UI, what to check differently"),
  guide:"https://playwright.dev/docs/",
  example:tr("Determine what the user should see, how to reproduce the condition and on which defect the test should fall. Examples Playwright In this world, a simulator, not a test runner."),
  items:[
    {
      topic:"pw-scope",name:tr("Boundaries"),title:tr("Browser or non-browser?"),doc:"best-practices",interact:scopeGame,
      lesson:tr("Direct action on the page, special API browser and verification outside of it."),
      intro:tr("Sort six tasks into three groups: HTML interactions, dedicated Playwright APIs, and actions the browser cannot perform alone."),
      hint:tr("Tab, download and dialogue are not elements HTML. System settings and subjective sensations require other tools."),
      win:tr("Playwright Manages browser pages and events. It is not a substitute for desktop management or human convenience assessment.")
    },
    {
      topic:"pw-priority",name:tr("Choice"),title:tr("One test before release"),doc:"best-practices",
      lesson:tr("For UI Choose an important repeatable path with an observable result."),
      intro:tr("For each release there is time for one browser test. What will give the most useful signal?"),
      sample:tr("1. Addition to the basket\n2. Everyone 500 discounting\n3. How pleasant is the design"),
      options:[tr("Check all discounts through UI"),tr("Add the item and check the name and quantity in the cart"),tr("Ask for a screenshot to appreciate the beauty")],answer:1,
      misses:[tr("The matrix of calculations is faster to check at the level of the function or API. Through UI Leave a few key examples."),"",tr("Screenshot comparison finds changes, but doesn't decide whether the interface is user-friendly.")],
      hint:tr("You need a real user path that can be verified."),
      win:tr("Checking through UI Complements quick logic tests rather than repeating all combinations.")
    },
    {
      topic:"pw-locator",name:tr("Locator"),title:tr("Survive the redesign"),doc:"locators",interact:locatorGame,
      lesson:tr("Role and available name are often more sustainable CSS-class and number."),
      intro:tr("Select the \"Save\" button locator. The simulator will test it on two versions of the form. Change the choice before launch."),
      hint:tr("In the second version, the order of the buttons and CSS-class. Which property has remained the same?"),
      win:tr("In both versions, there was exactly one button. If the names repeat, first narrow down the search area.")
    },
    {
      topic:"pw-action",name:tr("Click"),title:tr("There's a button, no click"),doc:"actionability",
      lesson:tr("Before the usual click Playwright expects the element to be available for interaction."),
      intro:tr("At boot time, the button closes the indicator. AI proposes force: true. What to do to check the user script?"),
      sample:`// ${tr("The button is visible, but it's blocked")}
await save.click({ force: true });`,
      options:[tr("Leave force all-test"),tr("Call in click through JavaScript user-generated"),tr("Normal click, Then check the result; at timeout, examine the overlap")],answer:2,
      misses:[tr("Forced action disables part of checks and can hide a problem with click availability."),tr("Programmatically sending an event does not prove that the user is able to press the button.")],
      hint:tr("The usual click checks including the possibility of receiving an event."),
      win:tr("Clicking on the available item does not prove preservation. We need a separate check on the results.")
    },
    {
      topic:"pw-wait",name:tr("Waiting"),title:tr("Catch a slow answer"),doc:"test-assertions",interact:waitGame,
      lesson:tr("Repeated testing waits for the desired state within the timeout, not a fixed number of seconds."),
      intro:tr("Two answers: 200 and 1200 ms. Comparison of strategies on an accelerated model. You need one that succeeds in both cases and does not expect too much."),
      hint:tr("Check the text before it appears. In the model, the waiting limit — 2000 miss."),
      win:tr("toHaveText repeat the test before success or timeout. The scale shows the model, not the exact intervals of the survey Playwright.")
    },
    {
      topic:"pw-dialog",name:tr("Dialogue"),title:tr("Where did the confirmation disappear?"),doc:"dialogs",
      lesson:tr("Built-in confirm — event dialog, (a) the modal window of HTML — page."),
      intro:tr("Removal in the test list causes window.confirm. We need to confirm the action. How to Prepare for the Click?"),
      sample:`// ${tr("install the handler here")}
await remove.click();`,
      options:["page.once('dialog', d => d.accept());","await page.getByText('OK').click();","page.once('dialog', d => console.log(d.message()));"],answer:0,
      misses:["",tr("Browser button confirm not-in DOM page."),tr("If you sign up but don’t accept or reject the dialogue, the action will hang.")],
      hint:tr("The processor must complete the dialogue. No handler Playwright by default rejects it."),
      win:tr("Subscription is placed before action. For HTML-Modals, on the contrary, will suit the page locators.")
    },
    {
      topic:"pw-files",name:tr("Files"),title:tr("Choose a picture without an OS window"),doc:"input#upload-files",
      lesson:tr("Download the test files through setInputFiles, Not through the system file selection window."),
      intro:tr("There's a page on it input type=file. You need to download a test avatar and check that there is a preview."),
      sample:`<label>${tr("Avatar")}
  <input type="file">
</label>`,
      options:[tr("Find the \"Open\" button in the OS window through page"),tr("Record the path by method fill()"),tr("await page.getByLabel('Avatar').setInputFiles('avatar.png');")],answer:2,
      misses:[tr("The system window does not have page locators."),tr("The file field is not a normal text input field.")],
      hint:tr("For input type=file at Playwright there's a separate method."),
      win:tr("setInputFiles specifies. Check the preview separately. There is an event for dynamic choice filechooser.")
    },
    {
      topic:"pw-frame",name:tr("Investment"),title:tr("The button behind the box"),doc:"frames",
      lesson:tr("Ugh iframe separate document. Use it to work inside it frameLocator."),
      intro:tr("In the learning widget inside iframe button Play. The same text appears in an external document. How to click inside the widget?"),
      sample:`<button>Play</button>
<iframe title="Player">…</iframe>`,
      options:["page.getByText('Play').first()","page.frameLocator('iframe').getByRole('button', {name:'Play'})","page.locator('iframe button')"],answer:1,
      misses:[tr("So you'll choose the outer button."),"",tr("CSS-Descendant selector does not go into the document iframe.")],
      hint:tr("First enter the document, then the element."),
      win:tr("The resulting locator can be called click(). Himself iframe contents iframe — searchable.")
    },
    {
      topic:"pw-tabs",name:tr("Tabs"),title:tr("Don't miss the new tab"),doc:"pages#handling-popups",
      lesson:tr("Event popup You need to start waiting for the action that opens the tab."),
      intro:tr("The link opens a new tab. Collect three lines so you don’t miss the event or block the click."),
      sample:`A  await link.click();
B  const tab = await pending;
C  const pending = page.waitForEvent('popup');`,
      options:["A → C → B","C → B → A","C → A → B"],answer:2,
      misses:[tr("A quick tab can appear before a subscription."),tr("You wait for the tab to the click that should open it.")],
      hint:tr("Create Promise, Click, then wait for the result."),
      win:tr("Separate facility Page allows you to check the contents of the tab. A similar order is applied to the event download.")
    },
    {
      topic:"pw-network",name:tr("Substitution"),title:tr("What the green test proved?"),doc:"mock",
      lesson:tr("Switching the response helps to check the response UI, It does not prove the validity of the real service."),
      intro:tr("The test substituted the response of the catalog and saw the product on the screen. Which conclusion is justified?"),
      sample:`await page.route('**/catalog', route =>
  route.fulfill({json: [{name: '${tr("Cube")}'}]})
);
// ${tr("On the page appeared \"Cube\"")}»`,
      options:[tr("UI showed the product from the prepared answer"),tr("This catalogue responds correctly"),tr("The goods are definitely in the database")],answer:0,
      misses:["",tr("The real answer in this test has been replaced."),tr("The base wasn't here.")],
      hint:tr("Distinguish what actually happened from what the test did."),
      win:tr("To test integration, a separate scenario is needed without this substitution, in a controlled environment.")
    },
    {
      topic:"pw-privacy",name:tr("Boundaries"),title:tr("Checking without real payment"),doc:"best-practices#avoid-testing-third-party-dependencies",
      lesson:tr("Real write-offs, other people's services and checks of the presence of a person should not be included in the usual UI-run-through."),
      intro:tr("V checkout there is a third-party payment and CAPTCHA. How to Statistically Check Processing Successful and Rejected Payments?"),
      sample:tr("Purpose: The reaction of our store\nConditions: No real purchases\nData: Test only"),
      options:[tr("Make a purchase with a real card at each launch"),tr("Use the provider’s test environment and official test mode CAPTCHA"),tr("Skip the checkout and always consider the order successful")],answer:1,
      misses:[tr("So there are real write-offs and dependence on someone else's system."),"",tr("That way we won't know anything about processing a refusal.")],
      hint:tr("For UI The answers can be modeled separately. Integration is checked with a validated test service."),
      win:tr("Check your own product in a permitted environment. Do not attempt to circumvent protection or make real payments.")
    },
    {
      topic:"pw-device",name:tr("The device"),title:tr("Emulator isn't a phone"),doc:"emulation",
      lesson:tr("Emulation changes browser settings, but does not turn a computer into a physical device."),
      intro:tr("V Playwright a mobile device profile is selected. The menu opens. What can you guarantee?"),
      sample:tr("Narrow viewport · touch · mobile UA\nThe Menu button opened the list"),
      options:[tr("The menu works in a verified browser configuration"),tr("The menu is convenient for all users"),tr("Everything works on any real phone")],answer:0,
      misses:["",tr("Convenience Requires Evaluation by People."),tr("Emulation does not reproduce the entire hardware and system environment.")],
      hint:tr("Formulate a conclusion only for the environment that is really tested."),
      win:tr("Emulation is useful for adaptive layout. Physical keyboard, system scripts and device performance check separately.")
    },
    {
      topic:"pw-final",name:tr("Final challenge"),title:tr("Green test, broken basket"),doc:"test-assertions",interact:assertionGame,
      lesson:tr("A good test runs on the correct version and detects a specific regression."),
      intro:tr("A single click must add exactly one product. Choose a check that will miss the correct version and notice both bugs."),
      hint:tr("The button and the counter are always visible. Check the exact number after the click."),
      win:tr("You checked the test itself on three versions. At the meeting, explain why one green run is not enough.")
    }
  ]
});

function scopeGame() {
  const cases = [
    [tr("Fill in the \"Name\" field in HTML-shape"),0,tr("getByLabel('Name').fill('mia') It works with the field on the page.")],
    [tr("Accept window.confirm"),1,tr("It's an event dialog, not a button HTML.")],
    [tr("Press the button in the OS settings"),2,tr("We need the tools to automate the OS itself.")],
    [tr("Check the basket text"),0,tr("Text available to locator and verification toHaveText.")],
    [tr("Get a downloaded file"),1,tr("Sign up for the event download click-through.")],
    [tr("Find out if the text is clear to the new user"),2,tr("You need to watch people, not just compare the text.")]
  ];
  const question = document.createElement("div");
  question.className = "output";
  scene.append(question);
  const choices = document.createElement("div");
  choices.className = "answers";
  controls.append(choices);
  let index = 0;
  function draw() {
    question.textContent = cases[index][0];
    $("trace").textContent = `${index+1} / ${cases.length}`;
    $("feedback").textContent = "";
    lock(false);
    go.disabled = true;
  }
  [tr("Page · HTML"),tr("API · browser event"),tr("Otherwise · off-browser")].forEach((label,i)=>{
    const button = document.createElement("button");
    button.textContent = label;
    button.onclick = () => {
      const [,answer,reason] = cases[index];
      $("feedback").textContent = reason;
      if (i!==answer) return wrongChoice();
      lock(true);
      go.disabled = false;
      if (index===cases.length-1) win();
    };
    choices.append(button);
  });
  go.textContent = tr("Next situation →");
  go.onclick = () => { index++;draw(); };
  draw();
}

function runModel(options,run) {
  $("trace").textContent = tr("Educational model · launchless Playwright");
  const choices = document.createElement("div");
  choices.className = "answers";
  controls.append(choices);
  go.disabled = true;
  go.textContent = tr("▶ Check on all versions");
  for (const [i,label] of shuffled(options.entries())) {
    const button = document.createElement("button");
    button.textContent = label;
    button.setAttribute("aria-pressed",false);
    button.onclick = () => {
      for (const item of choices.children) item.setAttribute("aria-pressed",item===button);
      $("feedback").textContent = "";
      go.disabled = false;
      go.onclick = () => {
        const error = run(i);
        if (error) {
          wrongChoice();
          $("feedback").textContent = error;
        }
        else {
          for (const action of scene.querySelectorAll("button")) action.disabled = true;
          win();
        }
      };
    };
    choices.append(button);
  }
}

function locatorGame() {
  const forms = [[tr("Save"),tr("Cancellation")],[tr("Cancellation"),tr("Save")]].map((labels,i)=>{
    const form = document.createElement("div");
    form.className = "miniPage";
    form.append(`${tr("Version")} ${i+1}`);
    for (const label of labels) {
      const button = document.createElement("button");
      button.textContent = label;
      if (label===tr("Save")) button.className = i ? "primary" : "save";
      button.onclick = () => { form.querySelector("small").textContent = `${tr("Pushed")}: ${label}`; };
      form.append(button);
    }
    const message = document.createElement("small");
    message.textContent = i ? tr("Class class: .primary") : tr("Class class: .save");
    form.append(message);
    scene.append(form);
    return form;
  });
  runModel(["page.locator('.save')","page.getByRole('button').first()",tr("page.getByRole('button', {name: 'Save'})")],i=>{
    const checks = forms.map(form=>{
      const buttons = [...form.querySelectorAll("button")];
      const match = i===0 ? form.querySelector(".save") : i===1 ? buttons[0] : buttons.find(b=>b.textContent===tr("Save"));
      for (const button of buttons) button.classList.toggle("picked",button===match);
      form.querySelector("small").textContent = match ? `${tr("Selected")}: ${match.textContent}` : tr("No match");
      return match?.textContent===tr("Save");
    });
    return checks.every(Boolean) ? "" : tr("After the redesign, the locator did not choose \"Save\". Compare the two versions.");
  });
}

function waitGame() {
  const rows = [200,1200].map(delay=>{
    const row = document.createElement("div");
    row.className = "case";
    row.append(`${tr("Answer through")} ${delay} ${tr("ms")}`);
    const result = document.createElement("div");
    row.append(result);
    scene.append(row);
    return {delay,result};
  });
  runModel([tr("Pause 500 miss → read out"),tr("Pause 2000 miss → read out"),tr("await expect(status).toHaveText('Ready', {timeout: 2000})")],i=>{
    const times = rows.map(({delay,result})=>{
      const time = [500,2000,delay][i];
      result.textContent = `${time>=delay ? tr("✓ Ready") : tr("✗ Still loading")} · ${tr("check-in")} ${time} ${tr("ms")}`;
      return time-delay;
    });
    if (times.some(t=>t<0)) return tr("On the slow version, the check came too early.");
    if (times.some(t=>t>0)) return tr("Both checks pass, but wait even after the text appears.");
    return "";
  });
}

function assertionGame() {
  const versions = [1,0,2].map((amount,i)=>{
    const card = document.createElement("div");
    card.className = "miniPage";
    const add = document.createElement("button");
    const counter = document.createElement("b");
    const result = document.createElement("small");
    add.textContent = tr("Add");
    counter.textContent = "0";
    add.onclick = ()=> { counter.textContent = String(Number(counter.textContent)+amount);result.textContent = tr("Manual sample"); };
    card.append([tr("Norma"),tr("bug A"),tr("Bug B")][i],add,counter,result);
    scene.append(card);
    return {add,counter,result};
  });
  runModel(["await expect(add).toBeVisible()","await expect(count).not.toHaveText('0')","await expect(count).toHaveText('1')"],i=>{
    const verdicts = versions.map(({add,counter,result})=>{
      counter.textContent = "0";
      add.click();
      const pass = i===0 ? !add.hidden : i===1 ? counter.textContent!=="0" : counter.textContent==="1";
      result.textContent = pass ? tr("Test passed") : tr("Test fell");
      return pass;
    });
    return verdicts[0] && !verdicts[1] && !verdicts[2] ? "" : tr("Test misses defect. Compare the counters after one click.");
  });
}
