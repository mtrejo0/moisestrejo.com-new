"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ExternalLinkIcon } from "lucide-react";

const sections = [
  { name: "Work Experience", id: "work" },
  { name: "Education", id: "education" },
  { name: "Leadership", id: "leadership" },
  { name: "Skills", id: "skills" },
  { name: "Awards & Honors", id: "awards" },
  { name: "Press", id: "press" },
];

export default function ResumePlusPlus() {
  const [sectionData, setSectionData] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = {};
        await Promise.all(
          sections.map(async (section) => {
            const response = await fetch(`/information/${section.id}.json`);
            if (!response.ok) {
              throw new Error(`HTTP error! status: ${response.status}`);
            }
            data[section.id] = await response.json();
          }),
        );
        setSectionData(data);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading)
    return (
      <div className="flex justify-center items-center py-12">
        Loading...
      </div>
    );
  if (error)
    return <div className="text-red-500 text-center">Error: {error}</div>;

  return (
    <div className="w-full">
      {sections.map((section) => (
        <Section
          key={section.id}
          section={section}
          data={sectionData[section.id]}
        />
      ))}
    </div>
  );
}

function Section({ section, data }) {
  if (!data) return null;

  return (
    <div className="mb-8">
      <h2 className="text-2xl font-bold mb-4 border-b-2 border-black pb-2">{section.name}</h2>
      <ul className="space-y-6">
        {data.map((item, index) => (
          <ResumeItem key={`${item.name}-${index}`} item={item} />
        ))}
      </ul>
    </div>
  );
}

function ResumeItem({ item, nested = false }) {
  return (
    <li className={nested ? "border-l-2 border-black pl-4" : undefined}>
      <h3 className="text-xl font-semibold">{item.name}</h3>
      {item.title ? <p className="text-gray-800">{item.title}</p> : null}
      <p className="text-gray-600">{item.year}</p>
      {item.description && item.description.length > 0 && (
        <ul className="list-disc list-inside mt-2 space-y-1">
          {item.description.map((desc, index) =>
            desc.length ? (
              <li key={index} className="text-gray-700">
                {desc}
              </li>
            ) : null,
          )}
        </ul>
      )}
      {item.links && item.links.length > 0 && (
        <ul className="mt-2 space-y-1">
          {item.links.map((link, index) => (
            <li key={index}>
              <Link
                href={link.link}
                className="text-blue-500 hover:underline inline-flex items-center"
                target="_blank"
                rel="noopener noreferrer"
              >
                {link.name}
                <ExternalLinkIcon className="ml-1 h-4 w-4" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {item.sub_items && item.sub_items.length > 0 && (
        <ul className="mt-4 space-y-4">
          {item.sub_items.map((subItem, index) => (
            <ResumeItem
              key={`${subItem.name}-${index}`}
              item={subItem}
              nested
            />
          ))}
        </ul>
      )}
    </li>
  );
}
