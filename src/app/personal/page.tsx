import { Suspense } from "react";
import { PainelDoPersonal } from "./PainelDoPersonal";

export const metadata = { title: "Meus alunos" };

export default function PersonalPage() {
  return (
    <Suspense>
      <PainelDoPersonal />
    </Suspense>
  );
}
