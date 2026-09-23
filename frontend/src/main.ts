import './style.css'
import heroImg from './assets/hero.png'

document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
  <div class="min-h-svh bg-slate-50 text-slate-700">
    <header class="px-6 py-4">
      <div
        class="flex h-12 w-12 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white text-[10px] font-medium uppercase tracking-wide text-slate-400"
        aria-label="Logo placeholder"
      >
        Logo
      </div>
    </header>

    <main class="mx-auto flex max-w-5xl flex-col px-6 pb-16">
      <h1 class="mb-10 text-center text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
        Welcome to StatsHero!
      </h1>

      <section class="grid items-center gap-12 md:grid-cols-2">
        <div class="space-y-6 text-left text-base leading-relaxed">
          <p>
            You may be surprised by how much time you spend watching YouTube videos.
            I sure was, and that's why I built <b>StatsHero</b>! 
            <br>
            <br> 
            <b>StatsHero</b> turns your YouTube activity into clear, engaging insights.
            These include time periods comparisons, total watch time, most watched channels,
            and much more data that is tailorable to your own preferences with custom filters. Data is
            displayed in a variety of charts and graphs for easy viewing and practical analysis.
            (Here are some example charts and graphs!)
          </p>
          <p>
            To use <b>StatsHero</b>, you must use Google Takeout to export your YouTube activity
            and upload the file called "<i>MyActivity.json</i>" using the button below.
            <button
              type="button"
              id="takeout-help-button"
              class="text-violet-600 underline underline-offset-2 hover:text-violet-500"
            >
              How do I get my Google Takeout file?
            </button>
          </p>
          <p class="text-sm text-slate-500">
            Note: <b>StatsHero</b> does not collect your personal data. Your Takeout file
            is only used to display data and gather YouTube video metadata. Personal data is
            never uploaded to the website or shared with third parties.
          </p>
        </div>

        <div class="relative mx-auto h-64 w-full max-w-sm">
          <div class="absolute top-8 left-0 z-0 h-40 w-52 rotate-[-8deg] rounded-xl bg-violet-200 shadow-lg"></div>
          <div class="absolute top-4 right-4 z-10 h-36 w-48 rotate-[6deg] rounded-xl bg-sky-200 shadow-lg"></div>
          <img
            src="${heroImg}"
            alt="Placeholder preview"
            class="absolute bottom-2 left-10 z-20 h-44 w-auto rotate-[3deg] rounded-xl object-cover shadow-xl"
          />
        </div>
      </section>

      <div class="mt-16 flex flex-col items-center gap-3">
        <label
          for="takeout-upload"
          class="cursor-pointer rounded-lg bg-violet-600 px-6 py-3 text-sm font-medium text-white shadow hover:bg-violet-500 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-violet-600"
        >
          Upload Takeout file
        </label>
        <input
          id="takeout-upload"
          type="file"
          accept=".zip"
          class="sr-only"
        />
        <p id="upload-filename" class="text-sm text-slate-500">No file selected</p>
      </div>
    </main>
  </div>

  <div id="takeout-help-modal" class="fixed inset-0 z-50 hidden">
    <div id="takeout-help-backdrop" class="absolute inset-0 bg-black/40"></div>
    <div class="relative flex min-h-full items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="takeout-help-title"
        class="relative w-full max-w-lg rounded-xl bg-white p-6 shadow-xl"
      >
        <div class="mb-4 flex items-start justify-between gap-4">
          <h2 id="takeout-help-title" class="text-xl font-semibold text-slate-900">
            How to get your Google Takeout file
          </h2>
          <button
            type="button"
            id="takeout-help-close"
            class="rounded-md px-2 py-1 text-lg leading-none text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            aria-label="Close"
          >
            &times;
          </button>
        </div>
        <ol class="list-decimal space-y-2 pl-5 text-left text-sm leading-relaxed text-slate-700">
          <li>Go to <a href="https://takeout.google.com/" target="_blank" rel="noopener noreferrer" class="font-medium text-violet-600 underline hover:text-violet-500">Google Takeout</a> and sign in with the Google account you use for YouTube.</li>
          <li>Deselect all products (found in "Step 1: Select data to include"), then scroll down and select "My Activity".</li>
          <li>Click "All activity data included", then "Deselect All", scroll down and select "YouTube", then click "OK" in that order.</li>
          <li>Click "Multiple formats", change Activity Records from "HTML" to "JSON", and press "OK".</li>
          <li>Scroll down, then click "Next Step" and then "Create export" (in "Step 2: Choose file type, frequency & destination").</li>
          <li>Retrieve the export from your preferred destination (Gmail is pretty quick), and unzip the export.</li>
          <li>In your new folder, go to Takeout > My Activity > YouTube > MyActivity.json, and upload that file to the website!</li>
        </ol>
        <p class="text-slate-700">Note: Google may send you email alerts regarding the Takeout, but you may disregard those. Also note that each Takeout can only be accessed up to one week after its completion.</p>
        <div class="mt-6 flex justify-end">
          <button
            type="button"
            id="takeout-help-close-footer"
            class="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-500"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  </div>
`

const uploadInput = document.querySelector<HTMLInputElement>('#takeout-upload')!
const filenameLabel = document.querySelector<HTMLParagraphElement>('#upload-filename')!

uploadInput.addEventListener('change', () => {
  const file = uploadInput.files?.[0]
  filenameLabel.textContent = file ? file.name : 'No file selected'
})

const helpButton = document.querySelector<HTMLButtonElement>('#takeout-help-button')!
const helpModal = document.querySelector<HTMLDivElement>('#takeout-help-modal')!
const helpBackdrop = document.querySelector<HTMLDivElement>('#takeout-help-backdrop')!
const helpClose = document.querySelector<HTMLButtonElement>('#takeout-help-close')!
const helpCloseFooter = document.querySelector<HTMLButtonElement>('#takeout-help-close-footer')!

const openHelpModal = () => {
  helpModal.classList.remove('hidden')
  helpClose.focus()
}

const closeHelpModal = () => {
  helpModal.classList.add('hidden')
  helpButton.focus()
}

helpButton.addEventListener('click', openHelpModal)
helpBackdrop.addEventListener('click', closeHelpModal)
helpClose.addEventListener('click', closeHelpModal)
helpCloseFooter.addEventListener('click', closeHelpModal)

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !helpModal.classList.contains('hidden')) {
    closeHelpModal()
  }
})
