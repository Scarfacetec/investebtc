export const ABC_URL = "https://abc24horas.investebtc.com.br";
export const ABC_DESCRIPTION = "Notícias do Grande ABC: Ribeirão Pires, Rio Grande da Serra, Santo André, São Bernardo do Campo, São Caetano do Sul, Diadema e Mauá. Informação local 24 horas.";
export const ABC_CITIES = [
  { name: "Ribeirão Pires", slug: "ribeirao-pires" },
  { name: "Rio Grande da Serra", slug: "rio-grande-da-serra" },
  { name: "Santo André", slug: "santo-andre" },
  { name: "São Bernardo do Campo", slug: "sao-bernardo-do-campo" },
  { name: "São Caetano do Sul", slug: "sao-caetano-do-sul" },
  { name: "Diadema", slug: "diadema" },
  { name: "Mauá", slug: "maua" },
];
export const abcOrganization = {
  "@context": "https://schema.org", "@type": "NewsMediaOrganization",
  "@id": `${ABC_URL}/#organization`, name: "ABC 24 Horas", url: ABC_URL,
  logo: `${ABC_URL}/abc24horas-logo-transparent.png`,
  description: ABC_DESCRIPTION,
  areaServed: ABC_CITIES.map(city => ({ "@type": "City", name: city.name, containedInPlace: { "@type": "State", name: "São Paulo" } })),
  sameAs: ["https://www.instagram.com/grandeabc24_horas/"],
};
