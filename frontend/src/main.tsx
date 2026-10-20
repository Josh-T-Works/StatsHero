import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'
import heroImg from './assets/hero.png'
import LogoL from './assets/Logo_L.svg'

function App() {
  const [selectedFilename, setSelectedFilename] = useState('No file selected')
  const [isHelpOpen, setIsHelpOpen] = useState(false)
  const helpButtonRef = useRef<HTMLButtonElement>(null)
  const helpCloseRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (isHelpOpen) {
      helpCloseRef.current?.focus()
    }
  }, [isHelpOpen])

  useEffect(() => {
    if (!isHelpOpen) {
      return
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsHelpOpen(false)
        helpButtonRef.current?.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isHelpOpen])

  const closeHelpModal = () => {
    setIsHelpOpen(false)
    helpButtonRef.current?.focus()
  }

  return (
    <>
      <div className="min-h-svh bg-slate-50 text-slate-700">
        <header className="px-6 py-4">
          <div>
            <img 
              src={LogoL}
              alt="StatsHero Logo"
              className="w-8"
            />
          </div>
        </header>

        <main className="mx-auto flex max-w-7xl flex-col px-6 pb-16">
          <h1 className="mb-10 text-center text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
            Welcome to StatsHero!
          </h1>

          <section className="grid items-center gap-12 md:grid-cols-2">
            <div className="space-y-6 text-left text-lg leading-relaxed">
              <p>
                You may be surprised by how much time you spend watching YouTube videos.
                I sure was, and that's why I built <b>StatsHero</b>!
                <br />
                <br />
                <b>StatsHero</b> turns your YouTube activity into clear, engaging insights.
                These include time period comparisons, most watched channels, and much more data 
                that is tailorable to your own preferences with custom filters. Data is displayed 
                in a variety of charts and graphs for easy viewing and practical analysis.
                (Here are some example charts and graphs!)
              </p>
              <p>
                To use <b>StatsHero</b>, you must use Google Takeout to export your YouTube activity,
                and then you must upload the file called "MyActivity.json" using the button below.{' '}
                <button
                  ref={helpButtonRef}
                  type="button"
                  className="text-violet-600 underline underline-offset-2 hover:text-violet-500"
                  onClick={() => setIsHelpOpen(true)}
                >
                  How do I get my Google Takeout file?
                </button>
              </p>
              <p className="text-sm text-slate-500">
                Note: <b>StatsHero</b> does not collect your personal data. Your Takeout file
                is only used to gather YouTube video metadata. Personal data is never stored or shared with third parties.
              </p>
            </div>

            <div className="relative mx-auto h-64 w-full max-w-sm">
              <div className="absolute top-8 left-0 z-0 h-40 w-52 rotate-[-8deg] rounded-xl bg-violet-200 shadow-lg"></div>
              <div className="absolute top-4 right-4 z-10 h-36 w-48 rotate-[6deg] rounded-xl bg-sky-200 shadow-lg"></div>
              <img
                src={heroImg}
                alt="Placeholder preview"
                className="absolute bottom-2 left-10 z-20 h-44 w-auto rotate-[3deg] rounded-xl object-cover shadow-xl"
              />
            </div>
          </section>

          <div className="mt-16 flex flex-col items-center gap-3">
            <label
              htmlFor="takeout-upload"
              className="cursor-pointer rounded-lg bg-violet-600 px-6 py-3 text-sm font-medium text-white shadow hover:bg-violet-500 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-violet-600"
            >
              Upload Takeout file
            </label>
            <input
              id="takeout-upload"
              type="file"
              accept=".json"
              className="sr-only"
              onChange={(event) => setSelectedFilename(event.target.files?.[0]?.name ?? 'No file selected')}
            />
            <p className="text-sm text-slate-500">{selectedFilename}</p>
          </div>

          {selectedFilename !== 'No file selected' && (
            <section aria-label="Results layout preview" className="mt-12">
              <div className="relative left-1/2 w-screen -translate-x-1/2">
                {[
                  'bg-sky-100',
                  'bg-emerald-100',
                  'bg-amber-100',
                  'bg-rose-100',
                ].map((color, index) => (
                  <div
                    key={`top-${index}`}
                    aria-label={`Results panel ${index + 1}`}
                    className={`relative min-h-svh ${color}`}
                  >
                    <span className="absolute left-6 top-6 text-lg font-medium text-slate-700">
                      General Data
                    </span>
                  </div>
                ))}

                <div className="grid grid-cols-2">
                  {[
                    'bg-violet-100',
                    'bg-orange-100',
                    'bg-cyan-100',
                    'bg-lime-100',
                  ].map((color, index) => (
                    <div
                      key={`middle-${index}`}
                      aria-label={`Results panel ${index + 5}`}
                      className={`relative min-h-svh ${color}`}
                    >
                      <span className="absolute left-6 top-6 text-sm font-medium text-slate-700">
                        Panel {index + 5}
                      </span>
                    </div>
                  ))}
                </div>

                {[
                  'bg-fuchsia-100',
                  'bg-teal-100',
                  'bg-yellow-100',
                  'bg-indigo-100',
                ].map((color, index) => (
                  <div
                    key={`bottom-${index}`}
                    aria-label={`Results panel ${index + 9}`}
                    className={`relative min-h-svh ${color}`}
                  >
                    <span className="absolute left-6 top-6 text-sm font-medium text-slate-700">
                      Panel {index + 9}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </main>
      </div>

      <div className={`fixed inset-0 z-50 ${isHelpOpen ? '' : 'hidden'}`}>
        <div className="absolute inset-0 bg-black/40" onClick={closeHelpModal}></div>
        <div className="relative flex min-h-full items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="takeout-help-title"
            className="relative w-full max-w-4xl rounded-xl bg-white p-6 shadow-xl"
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <h2 id="takeout-help-title" className="text-3xl font-semibold text-slate-900">
                How to get your Google Takeout file
              </h2>
              <button
                ref={helpCloseRef}
                type="button"
                className="rounded-md px-2 py-1 text-lg leading-none text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                aria-label="Close"
                onClick={closeHelpModal}
              >
                &times;
              </button>
            </div>
            <ol className="list-decimal space-y-3 pl-5 text-left text-lg leading-relaxed text-slate-700">
              <li>
                Go to{" "}
                <a
                  href="https://takeout.google.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-violet-600 underline hover:text-violet-500"
                >
                  Google Takeout
                </a>{" "}
                and sign in with the Google account you use for YouTube.
              </li>

              {/* Main Step 2 */}
              <li>
                In <b>Step 1: Select data to include</b>, complete the following:
                {/* Sub-steps nested directly inside step 2 */}
                <ul className="mt-1.5 list-none space-y-1.5 pl-4 text-slate-600">
                  <li>
                    <span className="font-semibold text-slate-800">a.</span> Deselect all products, then scroll down and select "My Activity".
                  </li>
                  <li>
                    <span className="font-semibold text-slate-800">b.</span> Click "All activity data included", then "Deselect All", select "YouTube", and click "OK".
                  </li>
                  <li>
                    <span className="font-semibold text-slate-800">c.</span> Click "Multiple formats", change "Activity records" from "HTML" to "JSON", and click "OK".
                  </li>
                </ul>
              </li>

              {/* Main Step 3 */}
              <li>
                In <b>Step 2: Choose file type, frequency & destination</b>, complete the following:
                <ul className="mt-1.5 list-none space-y-1.5 pl-4 text-slate-600">
                  <li>
                    <span className="font-semibold text-slate-800">a.</span> Select your preferred destination, and select "Export once" for the frequency.
                  </li>
                  <li>
                    <span className="font-semibold text-slate-800">b.</span> Select ".zip" for the file type, and "2 GB" for the file size. (The file will be much smaller than 2 GB)
                  </li>
                  <li>
                    <span className="font-semibold text-slate-800">c.</span> Click "Create export" and wait for your Takeout data to be collected. (This can take a while, so feel free to come back once it's done.)
                  </li>
                </ul>
              </li>

              <li>
                Once it's finished, retrieve the export from your preferred destination and unzip it.
              </li>

              <li>
                Go to{" "}
                <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-base text-slate-800">
                  Takeout &gt; My Activity &gt; YouTube &gt; MyActivity.json
                </code>
              , and upload that file to the website!
              </li>
            </ol>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-500"
                onClick={closeHelpModal}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

createRoot(document.getElementById('app')!).render(<App />)