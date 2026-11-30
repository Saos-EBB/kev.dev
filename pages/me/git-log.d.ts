declare module "virtual:git-log" {
  /** when: commit time in Vienna, "dd.mm.yyyy HH:MM" (vite.config.ts) */
  const commits: { hash: string; when: string; subject: string }[];
  export default commits;
}
