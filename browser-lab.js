"use strict";

addWorkshop({
  track:"browser",title:tr("Browser and Playwright"),icon:"▣",badge:tr("Browser pilot"),
  description:tr("What to test through the UI and what to check elsewhere"),
  guide:"https://playwright.dev/docs/",
  example:tr("Decide what users should see, how to reproduce the scenario and which bug should make the test fail. This world simulates Playwright without running it."),
  items:[
    {
      topic:"pw-scope",name:tr("Boundaries"),title:tr("Inside or outside the browser?"),doc:"best-practices",interact:scopeGame,
      lesson:tr("Distinguish page interactions, browser APIs and checks that require other tools."),
      intro:tr("Sort six tasks into three groups: HTML interactions, dedicated Playwright APIs, and actions the browser cannot perform alone."),
      hint:tr("Tabs, downloads and native dialogs aren't HTML elements. System settings need other tools, and usability needs human judgment."),
      win:tr("Playwright controls browser pages and events. It can't replace desktop automation or tell you whether people find a page easy to use.")
    },
    {
      topic:"pw-priority",name:tr("Choice"),title:tr("One test before release"),doc:"best-practices",
      lesson:tr("Choose an important, repeatable user journey with an observable result."),
      intro:tr("You have time for one browser test before release. Which one gives the most useful feedback?"),
      sample:tr("1. Add an item to the cart\n2. Check all 500 discount combinations\n3. Judge the design's appeal"),
      options:[tr("Check every discount through the UI"),tr("Add the item and check the name and quantity in the cart"),tr("Use a screenshot to judge the design's appeal")],answer:1,
      misses:[tr("Check discount combinations faster at the function or API level. Keep a few key examples for the UI."),"",tr("Screenshot comparison finds changes, but doesn't decide whether the interface is user-friendly.")],
      hint:tr("You need a real user path that can be verified."),
      win:tr("UI tests complement faster logic tests. They don't need to repeat every combination.")
    },
    {
      topic:"pw-locator",name:tr("Locator"),title:tr("Survive the redesign"),doc:"locators",interact:locatorGame,
      lesson:tr("A button’s role and accessible name often survive changes to its CSS class and position."),
      intro:tr("Choose a locator that finds the Save button in both versions of the form."),
      hint:tr("The buttons changed order and the Save button changed class. What stayed the same?"),
      win:tr("Your locator matched exactly one Save button in each form. If several buttons share a name, narrow the search to the relevant form first.")
    },
    {
      topic:"pw-action",name:tr("Click"),title:tr("A visible button that won't click"),doc:"actionability",
      lesson:tr("Before a normal click, Playwright checks whether the element can receive the action."),
      intro:tr("A loading indicator covers the button. An AI suggests force: true. How can you test the real user interaction?"),
      sample:`// ${tr("The button is visible, but it's blocked")}
await save.click({ force: true });`,
      options:[tr("Use force for every click in the test"),tr("Trigger a click with JavaScript instead of a user action"),tr("Click normally and check the result. If the click times out, inspect the overlay.")],answer:2,
      misses:[tr("Forcing the click skips some checks and can hide a blocked button."),tr("Programmatically sending an event does not prove that the user is able to press the button.")],
      hint:tr("A normal click checks whether the button can receive pointer events."),
      win:tr("A successful click doesn't prove that the changes were saved. Check the result separately.")
    },
    {
      topic:"pw-wait",name:tr("Waiting"),title:tr("Wait for a slow response"),doc:"test-assertions",interact:waitGame,
      lesson:tr("A retrying assertion waits for the expected state up to a timeout instead of sleeping for a fixed duration."),
      intro:tr("Compare strategies for simulated responses that take 200 ms and 1200 ms. Find one that passes in both cases without unnecessary waiting."),
      hint:tr("Wait for the expected text to appear. The simulator allows up to 2000 ms."),
      win:tr("toHaveText retries until the assertion passes or times out. This timeline is illustrative, not Playwright's exact polling schedule.")
    },
    {
      topic:"pw-dialog",name:tr("Dialog"),title:tr("Where did the confirmation disappear?"),doc:"dialogs",
      lesson:tr("A native confirm triggers a dialog event. An HTML modal is part of the page."),
      intro:tr("Deleting a list item opens window.confirm. How should you prepare to accept it before clicking Delete?"),
      sample:`// ${tr("install the handler here")}
await remove.click();`,
      options:["page.once('dialog', d => d.accept());","await page.getByText('OK').click();","page.once('dialog', d => console.log(d.message()));"],answer:0,
      misses:["",tr("The native confirmation button isn't part of the page DOM."),tr("If you register a handler but don't accept or dismiss the dialog, the action stalls.")],
      hint:tr("Your handler must resolve the dialog. Without a handler, Playwright dismisses it by default."),
      win:tr("Register the handler before the action. For an HTML modal, use page locators instead.")
    },
    {
      topic:"pw-files",name:tr("Files"),title:tr("Choose a picture without opening the file picker"),doc:"input#upload-files",
      lesson:tr("Upload test files with setInputFiles instead of interacting with the operating system's file picker."),
      intro:tr("The page has a file input. Upload a test avatar and check that a preview appears."),
      sample:`<label>${tr("Avatar")}
  <input type="file">
</label>`,
      options:[tr("Use a page locator to find Open in the system file picker"),tr("Enter the path with fill()"),tr("await page.getByLabel('Avatar').setInputFiles('avatar.png');")],answer:2,
      misses:[tr("Page locators can't reach the system file picker."),tr("The file field is not a normal text input field.")],
      hint:tr("Playwright has a dedicated method for file inputs."),
      win:tr("setInputFiles sets the file. Verify the preview separately. For dynamically created file inputs, listen for filechooser.")
    },
    {
      topic:"pw-frame",name:tr("Frames"),title:tr("A button inside a frame"),doc:"frames",
      lesson:tr("An iframe has a separate document. Use frameLocator to work inside it."),
      intro:tr("Both the main page and the widget in an iframe have a Play button. How do you click the one inside the widget?"),
      sample:`<button>Play</button>
<iframe title="Player">…</iframe>`,
      options:["page.getByText('Play').first()","page.frameLocator('iframe').getByRole('button', {name:'Play'})","page.locator('iframe button')"],answer:1,
      misses:[tr("That selects the outer button."),"",tr("A CSS descendant selector doesn't cross into an iframe's document.")],
      hint:tr("Locate the frame first, then the element inside it."),
      win:tr("frameLocator scopes the search to the iframe's document. Call click() on the button locator.")
    },
    {
      topic:"pw-tabs",name:tr("Tabs"),title:tr("Don't miss the new tab"),doc:"pages#handling-popups",
      lesson:tr("Start listening for the popup event before the action that opens the tab."),
      intro:tr("Put three lines in order so you catch the popup event without blocking the click that triggers it."),
      sample:`A  await link.click();
B  const tab = await pending;
C  const pending = page.waitForEvent('popup');`,
      options:["A → C → B","C → B → A","C → A → B"],answer:2,
      misses:[tr("A fast popup can open before you start listening."),tr("You're waiting for the tab before the click that opens it.")],
      hint:tr("Create the promise, click the link, then await the promise."),
      win:tr("The new Page lets you check the tab's contents. Use the same sequence for download events.")
    },
    {
      topic:"pw-network",name:tr("Mock response"),title:tr("What did the passing test prove?"),doc:"mock",
      lesson:tr("Mocking a response tests the UI's reaction, not the real service."),
      intro:tr("A test mocked the catalog response and found the product on screen. Which conclusion does that support?"),
      sample:`await page.route('**/catalog', route =>
  route.fulfill({json: [{name: '${tr("Cube")}'}]})
);
// ${tr("The page showed \"Cube\"")}»`,
      options:[tr("The UI displayed the product from the mock response"),tr("The real catalog service responds correctly"),tr("The product is definitely in the database")],answer:0,
      misses:["",tr("The mock replaced the real service response."),tr("This test didn't query the database.")],
      hint:tr("Separate what the test observed from what it supplied."),
      win:tr("Test the integration separately in a controlled environment without this mock.")
    },
    {
      topic:"pw-privacy",name:tr("Boundaries"),title:tr("Test checkout without real payments"),doc:"best-practices#avoid-testing-third-party-dependencies",
      lesson:tr("Keep real charges, external services and human verification out of routine UI tests."),
      intro:tr("Checkout uses a payment provider and CAPTCHA. How can you reliably test approved and declined payments?"),
      sample:tr("Purpose: The reaction of our store\nConditions: No real purchases\nData: Test only"),
      options:[tr("Pay with a real card on every run"),tr("Use the provider's test environment and the official CAPTCHA test mode"),tr("Skip the checkout and always consider the order successful")],answer:1,
      misses:[tr("That creates real charges and depends on an external service."),"",tr("That won't tell you how the store handles a declined payment.")],
      hint:tr("Simulate responses in UI tests. Check the integration separately with an approved test service."),
      win:tr("Check your own product in a permitted environment. Do not attempt to circumvent protection or make real payments.")
    },
    {
      topic:"pw-device",name:tr("Device"),title:tr("Emulation isn't a real phone"),doc:"emulation",
      lesson:tr("Emulation changes browser settings, but does not turn a computer into a physical device."),
      intro:tr("You select a mobile device profile in Playwright and the menu opens. What can you conclude?"),
      sample:tr("Narrow viewport · touch · mobile UA\nThe Menu button opened the list"),
      options:[tr("The menu opens in the tested browser configuration"),tr("The menu is convenient for all users"),tr("Everything works on any real phone")],answer:0,
      misses:["",tr("Usability requires human judgment."),tr("Emulation does not reproduce the entire hardware and system environment.")],
      hint:tr("Limit your conclusion to the environment you tested."),
      win:tr("Emulation helps test responsive layouts. Check hardware, system interactions and performance separately on real devices.")
    },
    {
      topic:"pw-final",name:tr("Final challenge"),title:tr("Passing test, broken cart"),doc:"test-assertions",interact:assertionGame,
      lesson:tr("A useful test passes on the correct version and fails on a specific regression."),
      intro:tr("One click should add exactly one item. Choose an assertion that passes on the correct version and catches both bugs."),
      hint:tr("The button and the counter are always visible. Check the exact number after the click."),
      win:tr("You tested your assertion against three versions. Explain why one passing run isn't enough.")
    }
  ]
});

function scopeGame() {
  const cases = [
    [tr("Fill in the Name field on an HTML form"),0,tr("getByLabel('Name').fill('mia') interacts with a field on the page.")],
    [tr("Accept window.confirm"),1,tr("This is a dialog event, not an HTML button.")],
    [tr("Press the button in the OS settings"),2,tr("This requires a tool that can automate the operating system.")],
    [tr("Check the cart text"),0,tr("Use a locator and the toHaveText assertion.")],
    [tr("Get a downloaded file"),1,tr("Start listening for the download event before clicking.")],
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
  [tr("Page · HTML"),tr("API · browser event"),tr("Outside the browser")].forEach((label,i)=>{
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
  go.textContent = tr("Next scenario →");
  go.onclick = () => { index++;draw(); };
  draw();
}

function runModel(options,run) {
  $("trace").textContent = tr("Simulation · Playwright isn't running");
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
  const forms = [[tr("Save"),tr("Cancel")],[tr("Cancel"),tr("Save")]].map((labels,i)=>{
    const form = document.createElement("div");
    form.className = "miniPage";
    form.append(`${tr("Version")} ${i+1}`);
    for (const label of labels) {
      const button = document.createElement("button");
      button.textContent = label;
      if (label===tr("Save")) button.className = i ? "primary" : "save";
      button.onclick = () => { form.querySelector("small").textContent = `${tr("Clicked")}: ${label}`; };
      form.append(button);
    }
    const message = document.createElement("small");
    message.textContent = i ? "CSS: .primary" : "CSS: .save";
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
    return checks.every(Boolean) ? "" : tr("The locator missed Save after the redesign. Compare the two versions.");
  });
}

function waitGame() {
  const rows = [200,1200].map(delay=>{
    const row = document.createElement("div");
    row.className = "case";
    row.append(`${tr("Response after")} ${delay} ${tr("ms")}`);
    const result = document.createElement("div");
    row.append(result);
    scene.append(row);
    return {delay,result};
  });
  runModel([tr("Wait 500 ms → read text"),tr("Wait 2000 ms → read text"),tr("await expect(status).toHaveText('Ready', {timeout: 2000})")],i=>{
    const times = rows.map(({delay,result})=>{
      const time = [500,2000,delay][i];
      result.textContent = `${time>=delay ? tr("✓ Ready") : tr("✗ Still loading")} · ${tr("checked at")} ${time} ${tr("ms")}`;
      return time-delay;
    });
    if (times.some(t=>t<0)) return tr("On the slow version, the check came too early.");
    if (times.some(t=>t>0)) return tr("Both checks pass, but they keep waiting after the text appears.");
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
    add.onclick = ()=> { counter.textContent = String(Number(counter.textContent)+amount);result.textContent = tr("Manual trial"); };
    card.append([tr("Correct version"),tr("Bug A"),tr("Bug B")][i],add,counter,result);
    scene.append(card);
    return {add,counter,result};
  });
  runModel(["await expect(add).toBeVisible()","await expect(count).not.toHaveText('0')","await expect(count).toHaveText('1')"],i=>{
    const verdicts = versions.map(({add,counter,result})=>{
      counter.textContent = "0";
      add.click();
      const pass = i===0 ? !add.hidden : i===1 ? counter.textContent!=="0" : counter.textContent==="1";
      result.textContent = pass ? tr("Test passed") : tr("Test failed");
      return pass;
    });
    return verdicts[0] && !verdicts[1] && !verdicts[2] ? "" : tr("Your test missed a bug. Compare the counters after one click.");
  });
}
