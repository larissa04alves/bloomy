"use client";

import { Screen } from "@/components/screen";
import { ByLayout, Column, Columns, WideFrame } from "@/components/tablet-layout";

import { AnsiedadeSemana } from "./components/AnsiedadeSemana";
import { AnxietyCard } from "./components/AnxietyCard";
import { DiarioCard } from "./components/DiarioCard";
import { HumorMes } from "./components/HumorMes";
import { MoodCard } from "./components/MoodCard";
import { RegistrosList } from "./components/RegistrosList";
import { SemanaCard } from "./components/SemanaCard";
import { useMente } from "./hooks/useMente";
import { useMenteTablet } from "./hooks/useMenteTablet";

export default function MentePage() {
  const { today, records, week, setMood, setAnxiety, saveNote } = useMente();
  const tablet = useMenteTablet(today, week);

  const mood = <MoodCard value={today?.mood ?? null} onSelect={setMood} />;
  const anxiety = <AnxietyCard value={today?.anxiety ?? null} onCommit={setAnxiety} />;
  const diario = <DiarioCard onSave={saveNote} />;
  const semana = <SemanaCard days={week} />;
  const registros = <RegistrosList records={records} />;
  const humorMes = <HumorMes {...tablet.humorMes} />;
  const ansiedadeSemana = <AnsiedadeSemana {...tablet.ansiedadeSemana} />;

  return (
    <WideFrame>
      <Screen title="Seu espaço" subtitle="Sem pressa e sem cobrança. Só um lugar pra registrar como você está.">
        <ByLayout
          phone={
            <>
              {mood}
              {anxiety}
              {diario}
              {semana}
              {registros}
            </>
          }
          portrait={
            <Columns className="grid-cols-2">
              <Column>
                {mood}
                {anxiety}
                {diario}
                {semana}
                {humorMes}
              </Column>
              <Column>
                {registros}
                {ansiedadeSemana}
              </Column>
            </Columns>
          }
          landscape={
            <Columns className="grid-cols-3">
              <Column>
                {mood}
                {anxiety}
                {ansiedadeSemana}
              </Column>
              <Column>
                {diario}
                {semana}
              </Column>
              <Column>
                {registros}
                {humorMes}
              </Column>
            </Columns>
          }
        />
      </Screen>
    </WideFrame>
  );
}
