"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Handshake, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import type { Partner } from "@/lib/partners";

export default function PartnersPreview() {
  const [partners, setPartners] = useState<Partner[]>([]);
  const [loadFailed, setLoadFailed] = useState(false);
  const [selectedPartner, setSelectedPartner] = useState<Partner | null>(null);

  useEffect(() => {
    let active = true;

    async function loadPartners() {
      try {
        const { data, error } = await supabase
          .from("partners")
          .select("id, name, category, description, website_url, logo_url, logo_path, created_at")
          .order("created_at", { ascending: false })
          .limit(4);

        if (error) throw error;
        if (active) setPartners((data ?? []) as Partner[]);
      } catch (error) {
        const details =
          error && typeof error === "object"
            ? {
                message: "message" in error ? String(error.message) : undefined,
                code: "code" in error ? String(error.code) : undefined,
                details: "details" in error ? String(error.details) : undefined,
                hint: "hint" in error ? String(error.hint) : undefined,
              }
            : { message: String(error) };

        console.error("[PARTNERS PREVIEW ERROR]", details);
        if (active) setLoadFailed(true);
      }
    }

    loadPartners();
    return () => {
      active = false;
    };
  }, []);

  return (
    <section id="partners" className="bg-white px-6 py-20 sm:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-green-700">
              Working together
            </p>
            <h2 className="mt-3 text-3xl font-bold text-[#142d4e] sm:text-4xl">
              Our Business Partners
            </h2>
            <p className="mt-4 text-base leading-7 text-slate-600">
              We work with trusted suppliers and businesses to source the right
              materials and deliver dependable projects.
            </p>
          </div>
          {partners.length > 0 && (
            <Link
              href="/partners"
              className="inline-flex w-fit items-center gap-2 font-semibold text-[#142d4e] transition hover:text-green-700"
            >
              Become a partner <ArrowRight size={18} />
            </Link>
          )}
        </div>

        {partners.length > 0 ? (
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {partners.map((partner) => (
              <article
                key={partner.id}
                className="rounded-xl border border-slate-200 bg-slate-50 p-6"
              >
                <div className="flex h-20 items-center justify-center rounded-lg bg-white p-3">
                  {partner.logo_url ? (
                    <Image
                      src={partner.logo_url}
                      alt={`${partner.name} logo`}
                      width={180}
                      height={80}
                      unoptimized
                      className="max-h-14 w-auto object-contain"
                    />
                  ) : (
                    <Handshake className="text-green-700" size={32} aria-hidden="true" />
                  )}
                </div>
                <h3 className="mt-4 text-lg font-bold text-[#142d4e]">{partner.name}</h3>
                {partner.category && (
                  <p className="mt-1 text-sm font-medium text-green-700">{partner.category}</p>
                )}
                {partner.description && (
                  <button
                    type="button"
                    onClick={() => setSelectedPartner(partner)}
                    className="mt-4 rounded-md bg-[#142d4e] px-4 py-2 text-sm font-semibold text-white transition hover:bg-green-700"
                  >
                    Read Description
                  </button>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div className="mt-10 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center">
            <Handshake className="mx-auto text-green-700" size={32} aria-hidden="true" />
            <p className="mt-3 font-semibold text-[#142d4e]">
              {loadFailed ? "Partner directory is being set up" : "Partner profiles coming soon"}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              {loadFailed
                ? "Please check back soon."
                : "Check back soon to see our network of trusted collaboration partners."}
            </p>
          </div>
        )}
      </div>

      {selectedPartner && (
        <div
          className="fixed inset-0 z-[250] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={() => setSelectedPartner(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="preview-partner-description-title"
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
              id="preview-partner-description-title"
              className="mb-3 pr-10 text-2xl font-extrabold leading-tight text-[#142d4e] md:text-3xl"
            >
              {selectedPartner.name}
            </h2>
            {selectedPartner.category && (
              <p className="mb-6 text-sm font-semibold text-green-700">
                {selectedPartner.category}
              </p>
            )}
            <div className="mb-7 h-px bg-slate-200" />
            <p className="whitespace-pre-wrap break-words text-sm leading-8 text-slate-600 [overflow-wrap:anywhere] md:text-base">
              {selectedPartner.description}
            </p>
            <button
              type="button"
              onClick={() => setSelectedPartner(null)}
              className="mt-8 w-full rounded-lg bg-[#142d4e] px-6 py-4 text-sm font-bold text-white transition hover:bg-[#1d4772]"
            >
              Close Description
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
