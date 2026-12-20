import { Siren } from "./Siren"
import { Birds, Town } from "./Scenes"

export const plates = [
  { name: "Σειρήνα", Art: Siren },
  { name: "Πτήση", Art: Birds },
  { name: "Νύχτα", Art: Town },
]

export const palettes = [
  {
    name: "Δύση",
    colors: { paper: "#FFEAC4", ink: "#141D43", red: "#F25031", gold: "#FFB934" },
  },
  {
    name: "Πεύκο",
    colors: { paper: "#ECF5D6", ink: "#073E39", red: "#0CAF96", gold: "#FAD440" },
  },
  {
    name: "Κύμα",
    colors: { paper: "#FFE4DC", ink: "#270F39", red: "#525FE8", gold: "#FF906C" },
  },
]
