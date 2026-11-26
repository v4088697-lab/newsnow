declare module "#newsnow-pages" {
  const pages: Record<string, string>
  export default pages
}

declare module "#newsnow-site" {
  const config: { origin: string }
  export default config
}
