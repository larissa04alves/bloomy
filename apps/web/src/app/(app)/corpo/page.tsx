"use client";

import { Screen } from "@/components/screen";
import { ByLayout, Column, Columns, WideFrame } from "@/components/tablet-layout";

import { AguaSemana } from "./components/AguaSemana";
import { HidratacaoSection } from "./components/HidratacaoSection";
import { MealModal } from "./components/MealModal";
import { RefeicoesSection } from "./components/RefeicoesSection";
import { RemediosSection } from "./components/RemediosSection";
import { ResumoCard } from "./components/ResumoCard";
import { WaterModal } from "./components/WaterModal";
import { useCorpo } from "./hooks/useCorpo";

export default function CorpoPage() {
  const { resumo, hidratacao, aguaSemana, refeicoes, remedios, waterModal, mealModal } =
    useCorpo();

  const resumoCard = <ResumoCard {...resumo} />;
  const agua = <HidratacaoSection {...hidratacao} />;
  const refeicoesSection = <RefeicoesSection {...refeicoes} />;
  const remediosSection = <RemediosSection {...remedios} />;
  const semana = <AguaSemana {...aguaSemana} />;

  return (
    <WideFrame>
      <Screen title="Corpo" subtitle="Seu físico de hoje">
        <ByLayout
          phone={
            <>
              {resumoCard}
              {agua}
              {refeicoesSection}
              {remediosSection}
            </>
          }
          portrait={
            <>
              {resumoCard}
              <Columns className="grid-cols-2">
                <Column>
                  {agua}
                  {remediosSection}
                  {semana}
                </Column>
                <Column>{refeicoesSection}</Column>
              </Columns>
            </>
          }
          landscape={
            <Columns className="grid-cols-3">
              <Column>
                {resumoCard}
                {agua}
              </Column>
              <Column>{refeicoesSection}</Column>
              <Column>
                {remediosSection}
                {semana}
              </Column>
            </Columns>
          }
        />

        <WaterModal {...waterModal} />
        <MealModal {...mealModal} />
      </Screen>
    </WideFrame>
  );
}
