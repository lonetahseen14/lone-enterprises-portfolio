"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Handshake, Globe2, X } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { supabase } from "@/lib/supabase";
import type { Partner } from "@/lib/partners";

export default function PartnersPage() {
  const [partners, setPartners] = useState<Partner[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedPartner, setSelectedPartner] = useState<Partner | null>(null);

  useEffect(() => {
    let active = true;

    async function loadPartners() {
      try {
        const { data, error: queryError } = await supabase
          .from("partners")
          .select("id, name, category, description, website_url, logo_url, logo_path, created_at")
          .order("name", { ascending: true });

        if (queryError) throw queryError;
        if (active) setPartners((data ?? []) as Partner[]);
      } catch (loadError) {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Partners could not be loaded right now."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadPartners();
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <Navbar />
      <main className="min-h-[60vh] bg-[#f3f6f9] px-6 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-green-700">
              Stronger together
            </p>
            <h1 className="mt-3 text-4xl font-bold text-[#142d4e] sm:text-5xl">
              Our Business Partners
            </h1>
            <p className="mt-5 text-base leading-8 text-slate-600">
              We work with reliable suppliers and businesses for materials,
              equipment, and services that help us deliver quality work.
            </p>
          </div>

          {loading ? (
            <p className="mt-14 text-center text-slate-600">Loading partners...</p>
          ) : error ? (
            <p className="mx-auto mt-14 max-w-2xl rounded-lg bg-red-50 p-4 text-center text-sm text-red-700">
              {error}
            </p>
          ) : partners.length === 0 ? (
            <div className="mx-auto mt-14 max-w-2xl rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <Handshake className="mx-auto text-green-700" size={40} aria-hidden="true" />
              <h2 className="mt-4 text-xl font-bold text-[#142d4e]">
                Partner profiles coming soon
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                We are building relationships with trusted suppliers and
                business partners. Check back soon to meet them.
              </p>
            </div>
          ) : (
            <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {partners.map((partner) => (
                <article
                  key={partner.id}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <div className="flex h-36 items-center justify-center rounded-xl bg-slate-50 p-5">
                    {partner.logo_url ? (
                      <Image
                        src={partner.logo_url}
                        alt={`${partner.name} logo`}
                        width={240}
                        height={120}
                        unoptimized
                        className="max-h-24 w-auto object-contain"
                      />
                    ) : (
                      <Handshake className="text-green-700" size={44} aria-hidden="true" />
                    )}
                  </div>
                  <div className="mt-5 flex items-start justify-between gap-4">
                    <div>
                      {partner.category && (
                        <p className="text-xs font-semibold uppercase tracking-wider text-green-700">
                          {partner.category}
                        </p>
                      )}
                      <h2 className="mt-1 text-xl font-bold text-[#142d4e]">
                        {partner.name}
                      </h2>
                    </div>
                    {partner.website_url && (
                      <a
                        href={partner.website_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Visit ${partner.name} website`}
                        className="rounded-full bg-green-50 p-2 text-green-700 transition hover:bg-green-100"
                      >
                        <Globe2 size={18} />
                      </a>
                    )}
                  </div>
                  {partner.description && (
                    <button
                      type="button"
                      onClick={() => setSelectedPartner(partner)}
                      className="mt-4 rounded-md bg-[#142d4e] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700"
                    >
                      Read Description
                    </button>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />

      {selectedPartner && (
        <div
          className="fixed inset-0 z-[250] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={() => setSelectedPartner(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="partner-description-title"
            className="relative max-h-[85vh] w-full max-w-2xl overflow-y-auto overflow-x-hidden rounded-2xl bg-white p-7 shadow-2xl md:p-10"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedPartner(null)}
              className="absolute right-5 top-5 rounded-full bg-slate-100 p-2 text-slate-600 transition hover:bg-slate-200 hover:text-[#142d4e]"
              aria-label="Close partner description"
            >
              <X size={22} />
            </button>

            <p className="mb-3 text-xs font-bold uppercase tracking-[3px] text-green-700">
              Business Partner
            </p>
            <h2
              id="partner-description-title"
              className="mb-3 pr-10 text-2xl font-extrabold leading-tight text-[#142d4e] md:text-3xl"
            >
              {selectedPartner.name}
            </h2>
            {selectedPartner.category && (
              <p className="mb-6 text-sm font-semibold text-green-700">
                {selectedPartner.category}
              </p>
            )}
            <div className="mb-6 h-px bg-slate-200" />
            <p className="w-full min-w-0 max-w-full whitespace-pre-wrap break-words text-sm leading-8 text-slate-600 [overflow-wrap:anywhere] md:text-base">
              {selectedPartner.description?.trim() || "No description has been added yet."}
            </p>
            {selectedPartner.website_url && (
              <a
                href={selectedPartner.website_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex items-center gap-2 font-semibold text-green-700 hover:text-green-800"
              >
                Visit website <Globe2 size={17} />
              </a>
            )}
            <div className="mt-9 border-t border-slate-100 pt-6">
              <button
                type="button"
                onClick={() => setSelectedPartner(null)}
                className="w-full rounded-lg bg-[#142d4e] px-6 py-4 text-sm font-bold text-white transition hover:bg-[#1d4772]"
              >
                Close Description
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
