/**
 * xStocks (tokenized stocks issued by Backed) that iwards features, on Ink (chain 57073).
 * Addresses come from https://api.xstocks.fi/api/v1/token and were checked on-chain:
 * symbol() matches, decimals() = 18.
 * Dividends and splits are applied by xStocks itself through a balance multiplier.
 *
 * Logos live in /public/logos/<ticker>.svg. Apple, NVIDIA, Tesla, Meta, Google, Strategy and SpaceX
 * come from Simple Icons (CC0). Amazon, Microsoft and SanDisk are simple stand-ins.
 */
export const STOCK_DECIMALS = 18;

export const STOCKS = [
  { ticker: "AAPLx", name: "Apple", address: "0x9d275685dc284c8eb1c79f6aba7a63dc75ec890a" },
  { ticker: "NVDAx", name: "NVIDIA", address: "0xc845b2894dbddd03858fd2d643b4ef725fe0849d" },
  { ticker: "TSLAx", name: "Tesla", address: "0x8ad3c73f833d3f9a523ab01476625f269aeb7cf0" },
  { ticker: "AMZNx", name: "Amazon", address: "0x3557ba345b01efa20a1bddc61f573bfd87195081" },
  { ticker: "METAx", name: "Meta", address: "0x96702be57cd9777f835117a809c7124fe4ec989a" },
  { ticker: "GOOGLx", name: "Alphabet", address: "0xe92f673ca36c5e2efd2de7628f815f84807e803f" },
  { ticker: "MSFTx", name: "Microsoft", address: "0x5621737f42dae558b81269fcb9e9e70c19aa6b35" },
  { ticker: "MSTRx", name: "Strategy", address: "0xae2f842ef90c0d5213259ab82639d5bbf649b08e" },
  { ticker: "SNDKx", name: "SanDisk", address: "0xb63efbc28860c8097e341de1fcf59456161e9d98" },
  { ticker: "SPCXx", name: "SpaceX", address: "0x68fa48b1c2fe52b3d776e1953e0e782b5044ce28" },
] as const;

export const logoFor = (ticker: string) => `/logos/${ticker}.svg`;
