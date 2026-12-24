export interface Writing {
  id: number;
  title: string;
  url: string;
  label: string; // link text, shown uppercase (e.g. "Publication", later "Blog")
}

export const writings: Writing[] = [
  {
    id: 1,
    title: "Stubborn or Sycophantic? Auditing What Sycophancy Evaluations Measure",
    url: "https://openreview.net/forum?id=WcbzSR7NB9",
    label: "Publication",
  },
];
