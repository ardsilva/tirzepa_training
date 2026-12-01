import { Suspense } from "react";
import { AlunoDoPersonal } from "./AlunoDoPersonal";

export const metadata = { title: "Aluno" };

export default function AlunoPage() {
  return (
    <Suspense>
      <AlunoDoPersonal />
    </Suspense>
  );
}
