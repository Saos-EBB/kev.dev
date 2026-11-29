declare module "virtual:git-log" {
  const commits: { hash: string; date: string; subject: string }[];
  export default commits;
}
