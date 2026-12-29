'use client'

import internalApps from "../../public/information/internalApps.json"

const InternalApp = ({ app }) => {
  return (
    <div className="bg-white rounded-xl shadow-md p-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-bold text-gray-800">
          <a 
            href={`/${app.id}`}
            target="_blank"
            rel="noreferrer"
            className="text-blue-600 hover:text-blue-800 underline transition-colors duration-200"
          >
            {app.name}
          </a>
        </h2>
        <span className="text-sm text-gray-500">
          {new Date(app.date).toLocaleDateString('en-US', {
            month: 'long',
            year: 'numeric',
            day: new Date(app.date).getDate() !== 0 ? 'numeric' : undefined
          })}
        </span>
      </div>
      <p className="text-gray-600 mb-2">{app.description}</p>
    </div>
  )
}

const Tools = () => {
  const sortedInternalApps = [...internalApps].sort(
    (a, b) => new Date(b.date) - new Date(a.date)
  );

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-3">Playground</h1>
      <p className="text-gray-600 mb-8 max-w-2xl leading-relaxed">
        Small interactive apps that run on this site — games, generators,
        utilities, and one-off experiments you can try in the browser. These
        aren&apos;t standalone products (those live under Products); they&apos;re
        built-in toys and tools hosted right here.
      </p>
      <div className="space-y-6">
        {sortedInternalApps.map((app, index) => (
          <InternalApp key={index} app={app} />
        ))}
      </div>
    </div>
  )
}

export default Tools
