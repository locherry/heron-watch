declare module "*.md" {
  // Metro resolves asset imports to a numeric module id
  const asset: number;
  export default asset;
}
