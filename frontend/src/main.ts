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
            StatsHero turns your YouTube watch history into clear, engaging insights.
            Upload a Google Takeout export and see what you actually watch—trends,
            channels, and habits—without building a spreadsheet by hand.
          </p>
          <p>
            To get your data, open Google Takeout, deselect all products, then select
            only YouTube and YouTube Music. Choose a JSON export, create the archive,
            and download the zip when Google emails you that it is ready.
          </p>
          <p class="text-sm text-slate-500">
            Disclaimer: StatsHero does not collect personal data. Your Takeout file
            stays on this device for analysis and is not uploaded to a server or
            shared with third parties.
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
`

const uploadInput = document.querySelector<HTMLInputElement>('#takeout-upload')!
const filenameLabel = document.querySelector<HTMLParagraphElement>('#upload-filename')!

uploadInput.addEventListener('change', () => {
  const file = uploadInput.files?.[0]
  filenameLabel.textContent = file ? file.name : 'No file selected'
})
