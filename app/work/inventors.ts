export const customObjectsInventors = [
  "Stuart P. Layton",
  "Bryan Ash",
  "Jared Williams",
  "Sophie Higgs",
  "Robert McEneaney",
  "Anna Perko",
];

export const entityResolutionInventors = [
  "Hector Urdiales",
  "Marco Lagi",
  "Stuart P. Layton",
  "Bryan Ash",
  "Sophie Higgs",
  "Robert McEneaney",
  "Anna Coffey",
  "Jared Williams",
  "Stephen J. Purcell",
];

export const formatNames = (names: string[]) =>
  new Intl.ListFormat("en", { type: "conjunction" }).format(names);
