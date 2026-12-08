"use client";

import { HidratacaoSection } from "@/app/(app)/corpo/components/HidratacaoSection";
import { MealModal } from "@/app/(app)/corpo/components/MealModal";
import { WaterModal } from "@/app/(app)/corpo/components/WaterModal";
import { DiarioCard } from "@/app/(app)/mente/components/DiarioCard";
import { ByLayout, Column, Columns, WideFrame } from "@/components/tablet-layout";

import { ConsultaCard } from "./components/ConsultaCard";
import { HomeError } from "./components/HomeError";
import { HomeSkeleton } from "./components/HomeSkeleton";
import { HumorCard } from "./components/HumorCard";
import { IniciarTreino } from "./components/IniciarTreino";
import { LinhaDoDia } from "./components/LinhaDoDia";
import { ProgressoDia } from "./components/ProgressoDia";
import { RituaisGrid } from "./components/RituaisGrid";
import { SaudacaoHeader } from "./components/SaudacaoHeader";
import { SuaSemana } from "./components/SuaSemana";
import { useHoje } from "./hooks/useHoje";

export default function HomePage() {
  const {
    today,
    moodIndex,
    loading,
    error,
    reload,
    setMood,
    saveNote,
    days,
    weekError,
    linha,
    treinos,
    hidratacao,
    waterModal,
    openWater,
  } = useHoje();

  if (!today) {
    return (
      <WideFrame>
        {error && !loading ? <HomeError onRetry={reload} /> : <HomeSkeleton />}
      </WideFrame>
    );
  }

  // Carregando: reserva o espaço do card para o resto da Hoje não descer quando a semana chega.
  const semana = (stacked: boolean) =>
    days || !weekError ? <SuaSemana days={days} today={today.day} stacked={stacked} /> : null;
  const progresso = <ProgressoDia today={today} />;
  const humor = (
    <HumorCard
      value={moodIndex}
      registered={today.checkin.mood !== null}
      onChange={setMood}
    />
  );
  const consulta = <ConsultaCard appointment={today.nextAppointment} />;
  const linhaDoDia = (
    <LinhaDoDia
      items={linha.items}
      loading={linha.loading}
      doneCount={linha.doneCount}
      onAct={linha.act}
      onWater={openWater}
      onMeal={() => linha.openMeal()}
    />
  );
  const diario = <DiarioCard onSave={saveNote} />;
  const agua = <HidratacaoSection {...hidratacao} />;
  const iniciar = (
    <IniciarTreino
      workouts={treinos.workouts}
      startingId={treinos.startingId}
      onStart={treinos.start}
      onOpen={treinos.openList}
    />
  );

  return (
    <WideFrame>
      <div className="flex flex-1 flex-col gap-4 px-5.5 pt-5">
        <SaudacaoHeader
          period={today.period}
          name={today.name}
          image={today.image}
          day={today.day}
        />
        <ByLayout
          phone={
            <>
              {progresso}
              {semana(true)}
              {humor}
              <RituaisGrid today={today} />
              {consulta}
            </>
          }
          portrait={
            <>
              {semana(false)}
              <Columns className="grid-cols-[320px_minmax(0,1fr)]">
                <Column>
                  {progresso}
                  {humor}
                  {agua}
                  {iniciar}
                  {consulta}
                </Column>
                <Column>
                  {linhaDoDia}
                  {diario}
                </Column>
              </Columns>
            </>
          }
          landscape={
            <Columns className="grid-cols-[300px_minmax(0,1fr)_300px]">
              <Column>
                {progresso}
                {humor}
                {consulta}
                {diario}
              </Column>
              {linhaDoDia}
              <Column>
                {agua}
                {iniciar}
                {semana(true)}
              </Column>
            </Columns>
          }
        />
      </div>

      <MealModal {...linha.mealModal} />
      <WaterModal {...waterModal} />
    </WideFrame>
  );
}
