import { jsonPourScript } from "@/lib/jsonPourScript";

interface JsonLdProps {
  data: object;
}

export default function JsonLd({ data }: JsonLdProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: jsonPourScript(data) }}
    />
  );
}