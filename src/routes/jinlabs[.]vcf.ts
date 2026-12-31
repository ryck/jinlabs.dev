import { createFileRoute } from "@tanstack/react-router"

import logo from "../../public/icon-192.png?inline"
import { vcard } from "@/lib/vcard"

// The company's contact card, prerendered to a static file. The logo is
// inlined by Vite as a data URL: the card wants the bare base64

export const Route = createFileRoute("/jinlabs.vcf")({
  server: {
    handlers: {
      GET: () =>
        new Response(vcard(logo.split(",")[1]), {
          headers: { "Content-Type": "text/vcard; charset=utf-8" },
        }),
    },
  },
})
