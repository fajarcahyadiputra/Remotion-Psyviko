import React from "react";
import { Composition } from "remotion";
import { BuildFromStones } from "./compositions/BuildFromStones";
import { BuildFromStonesSchema } from "./compositions/BuildFromStones/schema";
import { CarLoanTrap } from "./compositions/CarLoanTrap";
import { CarLoanTrapSchema } from "./compositions/CarLoanTrap/schema";
import { CreditCardDebtShort } from "./compositions/CreditCardDebtShort";
import { CreditCardDebtSchema } from "./compositions/CreditCardDebtShort/schema";
import { EPISODE_TOTAL_FRAMES as CREDIT_CARD_TOTAL_FRAMES } from "./compositions/CreditCardDebtShort/timeline";
import { DeliveryTrapShort } from "./compositions/DeliveryTrapShort";
import { DeliveryTrapSchema } from "./compositions/DeliveryTrapShort/schema";
import { EPISODE_TOTAL_FRAMES as DELIVERY_TRAP_TOTAL_FRAMES } from "./compositions/DeliveryTrapShort/timeline";
import { DoorDashHabitTrap } from "./compositions/DoorDashHabitTrap";
import { DoorDashHabitTrapSchema } from "./compositions/DoorDashHabitTrap/timeline";
import { FourEasyPayments } from "./compositions/FourEasyPayments";
import { FourEasyPaymentsSchema } from "./compositions/FourEasyPayments/timeline";
import { FourMinersBlueprint } from "./compositions/FourMinersBlueprint";
import { FourMinersBlueprintSchema } from "./compositions/FourMinersBlueprint/schema";
import { EPISODE_TOTAL_FRAMES as FOUR_MINERS_TOTAL_FRAMES } from "./compositions/FourMinersBlueprint/timeline";
import { IntrovertsHateSmallTalk } from "./compositions/IntrovertsHateSmallTalk";
import { IntrovertsHateSmallTalkSchema } from "./compositions/IntrovertsHateSmallTalk/schema";
import { EPISODE_TOTAL_FRAMES } from "./compositions/IntrovertsHateSmallTalk/timeline";
import { JanuaryGymCrowd } from "./compositions/JanuaryGymCrowd";
import { JanuaryGymCrowdSchema } from "./compositions/JanuaryGymCrowd/schema";
import { LookingRichKeepsYouBroke } from "./compositions/LookingRichKeepsYouBroke";
import { LookingRichSchema } from "./compositions/LookingRichKeepsYouBroke/schema";
import {
  OverthinkerVsDoerDemo,
  OverthinkerVsDoerSchema,
} from "./compositions/OverthinkerVsDoerDemo";
import { QuietMindsHear } from "./compositions/QuietMindsHear";
import { QuietMindsHearSchema } from "./compositions/QuietMindsHear/schema";
import { EPISODE_TOTAL_FRAMES as QUIET_MINDS_TOTAL_FRAMES } from "./compositions/QuietMindsHear/timeline";
import { SocialBatteryContrast } from "./compositions/SocialBatteryContrast";
import {
  computeSocialBatteryTiming,
  SocialBatteryContrastSchema,
} from "./compositions/SocialBatteryContrast/timeline";
import { getDefaultCoverCtaProps } from "./config/coverCtaConfig";
import { StopFakingLoud } from "./compositions/StopFakingLoud";
import { StopFakingLoudSchema } from "./compositions/StopFakingLoud/schema";
import { EPISODE_TOTAL_FRAMES as STOP_FAKING_TOTAL_FRAMES } from "./compositions/StopFakingLoud/timeline";
import { StopWaitingForMonday } from "./compositions/StopWaitingForMonday";
import { StopWaitingForMondaySchema } from "./compositions/StopWaitingForMonday/schema";
import { ThirtyDaysReadingEditorial } from "./compositions/ThirtyDaysReadingEditorial";
import { ThirtyDaysReadingEditorialSchema } from "./compositions/ThirtyDaysReadingEditorial/schema";
import { EPISODE_TOTAL_FRAMES as THIRTY_DAYS_READING_TOTAL_FRAMES } from "./compositions/ThirtyDaysReadingEditorial/timeline";
import { TwoHundredTwentyYearsEditorial } from "./compositions/TwoHundredTwentyYearsEditorial";
import { TwoHundredTwentyYearsEditorialSchema } from "./compositions/TwoHundredTwentyYearsEditorial/schema";
import { EPISODE_TOTAL_FRAMES as TWO_HUNDRED_TWENTY_YEARS_TOTAL_FRAMES } from "./compositions/TwoHundredTwentyYearsEditorial/timeline";
import {
  MindsetRailRaceSchema,
  MindsetRailRaceShort,
} from "./compositions/MindsetRailRaceShort";
import { EPISODE_TOTAL_FRAMES as MINDSET_RAIL_RACE_TOTAL_FRAMES } from "./compositions/MindsetRailRaceShort/timeline";
import { WhoDoesntLetGo } from "./compositions/WhoDoesntLetGo";
import { WhoDoesntLetGoSchema } from "./compositions/WhoDoesntLetGo/schema";
import { EPISODE_TOTAL_FRAMES as WHO_DOESNT_LET_GO_TOTAL_FRAMES } from "./compositions/WhoDoesntLetGo/timeline";
import { ThreeSixtyFiveRunShort } from "./compositions/ThreeSixtyFiveRunShort";
import { ThreeSixtyFiveRunSchema } from "./compositions/ThreeSixtyFiveRunShort/schema";
import { EPISODE_TOTAL_FRAMES as THREE_SIXTY_FIVE_RUN_TOTAL_FRAMES } from "./compositions/ThreeSixtyFiveRunShort/timeline";
import {
  WeightOfLifeSchema,
  WeightOfLifeShort,
} from "./compositions/WeightOfLifeShort";
import { EPISODE_TOTAL_FRAMES as WEIGHT_OF_LIFE_TOTAL_FRAMES } from "./compositions/WeightOfLifeShort/timeline";
import {
  ThemePreviewShowcase,
  ThemePreviewShowcaseSchema,
} from "./compositions/ThemePreviewShowcase";
import { TwoAmDoomscrollTrap } from "./compositions/TwoAmDoomscrollTrap";
import { TwoAmDoomscrollTrapSchema } from "./compositions/TwoAmDoomscrollTrap/timeline";
import { COLORS } from "./lib/theme";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="ThreeSixtyFiveRunShort"
        component={ThreeSixtyFiveRunShort}
        durationInFrames={THREE_SIXTY_FIVE_RUN_TOTAL_FRAMES}
        fps={60}
        width={1080}
        height={1920}
        schema={ThreeSixtyFiveRunSchema}
        defaultProps={{
          themeId: "architect_blueprint",
          layoutMode: "single_stage",
          punchlineLine1: "MOTIVATION FADES FAST.",
          punchlineLine2: "OBSESSION NEVER STOPS.",
          randomBgm: true,
          musicSeed: 17,
          bgmSrc: "audio/music/X-COOL_Instrumental_-_Ultra_Slowed.mp3",
          bgmStartSec: 8,
          bgmVolume: 0.46,
          retentionLayerVolume: 0.34,
          enableRetentionLayer: true,
          enableAudio: true,
        }}
      />
      <Composition
        id="WhoDoesntLetGo"
        component={WhoDoesntLetGo}
        durationInFrames={WHO_DOESNT_LET_GO_TOTAL_FRAMES}
        fps={60}
        width={1080}
        height={1920}
        schema={WhoDoesntLetGoSchema}
        defaultProps={{
          themeId: "architect_blueprint",
          layoutMode: "single_stage",
          hookTitle: "GUESS WHO REACHES TOP",
          punchlineLine1: "FEELINGS START THE CLIMB",
          punchlineLine2: "DISCIPLINE FINISHES IT.",
          randomBgm: true,
          musicSeed: 29,
          bgmSrc: "audio/music/Aylex - Off Road (freetouse.com).mp3",
          bgmStartSec: 8,
          bgmVolume: 0.46,
          retentionLayerVolume: 0.34,
          enableRetentionLayer: true,
          enableAudio: true,
        }}
      />
      <Composition
        id="MindsetRailRaceShort"
        component={MindsetRailRaceShort}
        durationInFrames={MINDSET_RAIL_RACE_TOTAL_FRAMES}
        fps={60}
        width={1080}
        height={1920}
        schema={MindsetRailRaceSchema}
        defaultProps={{
          themeId: "architect_blueprint",
          layoutMode: "single_stage",
          hookTitle: "WHO REACHES THE END?",
          punchlineLine1: "SPEED STARTS THE RACE.",
          punchlineLine2: "DISCIPLINE FINISHES IT.",
          bgmSrc: "audio/music/Aylex - Off Road (freetouse.com).mp3",
          bgmStartSec: 8,
          bgmVolume: 0.44,
          retentionLayerVolume: 0.32,
          enableRetentionLayer: true,
          enableAudio: true,
        }}
      />
      <Composition
        id="WeightOfLifeShort"
        component={WeightOfLifeShort}
        durationInFrames={WEIGHT_OF_LIFE_TOTAL_FRAMES}
        fps={60}
        width={1080}
        height={1920}
        schema={WeightOfLifeSchema}
        defaultProps={{
          themeId: "architect_blueprint",
          layoutMode: "single_stage",
          hookTitle: "THE WEIGHT OF LIFE",
          punchlineLine1: "NO ONE IS COMING.",
          punchlineLine2: "BECOME YOUR OWN TEAM.",
          randomBgm: true,
          musicSeed: 57,
          bgmSrc: "audio/music/Walen - Roses (freetouse.com).mp3",
          bgmStartSec: 8,
          bgmVolume: 0.46,
          retentionLayerVolume: 0.32,
          enableRetentionLayer: true,
          enableAudio: true,
        }}
      />
      <Composition
        id="TwoHundredTwentyYearsEditorial"
        component={TwoHundredTwentyYearsEditorial}
        durationInFrames={TWO_HUNDRED_TWENTY_YEARS_TOTAL_FRAMES}
        fps={60}
        width={1080}
        height={1920}
        schema={TwoHundredTwentyYearsEditorialSchema}
        defaultProps={{
          themeId: "architect_blueprint",
          layoutMode: "single_stage",
          hookTitle: "SAME $200/MO FOR 20 YEARS",
          punchlineLine1: "Saving protects money.",
          punchlineLine2: "Investing multiplies it.",
          randomBgm: true,
          musicSeed: 43,
          bgmSrc: "audio/music/Aylex - Off Road (freetouse.com).mp3",
          bgmStartSec: 8,
          bgmVolume: 0.46,
          retentionLayerVolume: 0.32,
          enableRetentionLayer: true,
          enableAudio: true,
        }}
      />
      <Composition
        id="ThirtyDaysReadingEditorial"
        component={ThirtyDaysReadingEditorial}
        durationInFrames={THIRTY_DAYS_READING_TOTAL_FRAMES}
        fps={60}
        width={1080}
        height={1920}
        schema={ThirtyDaysReadingEditorialSchema}
        defaultProps={{
          themeId: "architect_blueprint",
          layoutMode: "single_stage",
          hookTitle: "30 DAYS OF READING",
          punchlineLine1: "Speed stacks books.",
          punchlineLine2: "Discipline keeps wisdom.",
          randomBgm: true,
          musicSeed: 31,
          bgmSrc: "audio/music/Walen - Roses (freetouse.com).mp3",
          bgmStartSec: 8,
          bgmVolume: 0.46,
          retentionLayerVolume: 0.32,
          enableRetentionLayer: true,
          enableAudio: true,
        }}
      />
      <Composition
        id="FourMinersBlueprint"
        component={FourMinersBlueprint}
        durationInFrames={FOUR_MINERS_TOTAL_FRAMES}
        fps={60}
        width={1080}
        height={1920}
        schema={FourMinersBlueprintSchema}
        defaultProps={{
          themeId: "architect_blueprint",
          layoutMode: "single_stage",
          hookTitle: "WHO WILL GET THERE FIRST?",
          punchlineLine1: "Intensity starts fast.",
          punchlineLine2: "Consistency finishes.",
          bgmSrc: "audio/music/X-COOL-Instrumental-SnapYT.App.m4a",
          bgmStartSec: 8,
          bgmVolume: 0.46,
          retentionLayerVolume: 0.32,
          enableRetentionLayer: true,
          enableAudio: true,
        }}
      />
      <Composition
        id="CreditCardDebtShort"
        component={CreditCardDebtShort}
        durationInFrames={CREDIT_CARD_TOTAL_FRAMES}
        fps={60}
        width={1080}
        height={1920}
        schema={CreditCardDebtSchema}
        defaultProps={{
          themeId: "editorial_paper",
          layoutMode: "horizontal_split",
          hookTitle: "THE $5,000 DEBT TRAP",
          punchlineLine1: "MINIMUM PAYMENTS",
          punchlineLine2: "BUILD MAXIMUM CHAINS.",
          bgmSrc: "audio/music/Pufino - Lucifer (freetouse.com).mp3",
          bgmStartSec: 8,
          bgmVolume: 0.46,
          retentionLayerVolume: 0.32,
          enableRetentionLayer: true,
          enableAudio: true,
        }}
      />
      <Composition
        id="DeliveryTrapShort"
        component={DeliveryTrapShort}
        durationInFrames={DELIVERY_TRAP_TOTAL_FRAMES}
        fps={60}
        width={1080}
        height={1920}
        schema={DeliveryTrapSchema}
        defaultProps={{
          themeId: "retro_risograph",
          layoutMode: "weighted_split",
          hookTitle: "THE $30 DINNER TRAP",
          punchlineLine1: "CONVENIENCE TODAY",
          punchlineLine2: "COSTS FREEDOM TOMORROW.",
          bgmSrc: "audio/music/Aylex - Off Road (freetouse.com).mp3",
          bgmStartSec: 8,
          bgmVolume: 0.46,
          retentionLayerVolume: 0.32,
          enableRetentionLayer: true,
          enableAudio: true,
        }}
      />
      <Composition
        id="QuietMindsHear"
        component={QuietMindsHear}
        durationInFrames={QUIET_MINDS_TOTAL_FRAMES}
        fps={60}
        width={1080}
        height={1920}
        schema={QuietMindsHearSchema}
        defaultProps={{
          themeId: "daylight_swiss",
          layoutMode: "single_stage",
          bpm: 120,
          hookTitle: "BIG PROBLEM. 2 REACTIONS.",
          punchlineLine1: "QUIET MINDS HEAR",
          punchlineLine2: "WHAT LOUD MOUTHS MISS.",
          bgmSrc: "audio/music/X-COOL-Instrumental-SnapYT.App.m4a",
          bgmStartSec: 8,
          bgmVolume: 0.42,
          retentionLayerVolume: 0.34,
          enableRetentionLayer: true,
          enableAudio: true,
        }}
      />
      <Composition
        id="StopFakingLoud"
        component={StopFakingLoud}
        durationInFrames={STOP_FAKING_TOTAL_FRAMES}
        fps={60}
        width={1080}
        height={1920}
        schema={StopFakingLoudSchema}
        defaultProps={{
          themeId: "retro_risograph",
          layoutMode: "weighted_split",
          bpm: 120,
          hookTitle: "TWO INTROVERTS. ONE CROWD.",
          punchlineLine1: "STOP FAKING LOUD",
          punchlineLine2: "JUST TO FIT IN.",
          bgmSrc: "audio/music/Aylex - Off Road (freetouse.com).mp3",
          bgmStartSec: 8,
          bgmVolume: 0.42,
          retentionLayerVolume: 0.36,
          enableRetentionLayer: true,
          enableAudio: true,
        }}
      />
      <Composition
        id="IntrovertsHateSmallTalk"
        component={IntrovertsHateSmallTalk}
        durationInFrames={EPISODE_TOTAL_FRAMES}
        fps={60}
        width={1080}
        height={1920}
        schema={IntrovertsHateSmallTalkSchema}
        defaultProps={{
          themeId: "sage_botanical",
          layoutMode: "single_stage",
          bpm: 120,
          hookTitle: "THE INTROVERT BATTERY",
          punchlineLine1: "INTROVERTS DON'T HATE TALKING.",
          punchlineLine2: "THEY HATE SMALL TALK.",
          bgmSrc: "audio/music/Walen - Roses (freetouse.com).mp3",
          bgmStartSec: 8,
          bgmVolume: 0.56,
          enableAudio: true,
        }}
      />
      <Composition
        id="ThemePreviewShowcase"
        component={ThemePreviewShowcase}
        durationInFrames={180}
        fps={60}
        width={1080}
        height={1920}
        schema={ThemePreviewShowcaseSchema}
        defaultProps={{}}
      />
      <Composition
        id="SocialBatteryContrast"
        component={SocialBatteryContrast}
        durationInFrames={2158}
        fps={60}
        width={1080}
        height={1920}
        schema={SocialBatteryContrastSchema}
        calculateMetadata={({ props }) => ({
          durationInFrames: computeSocialBatteryTiming(props).totalFrames,
        })}
        defaultProps={{
          durationSec: 34,
          hookTitle: "SAME PARTY. TWO BATTERIES.",
          punchlineLine1: "SOLITUDE ISN'T LONELINESS.",
          punchlineLine2: "IT'S A CHARGER.",
          bgmSrc: "audio/music/Epic Spectrum - Ethos (freetouse.com).mp3",
          bgmStartSec: 8,
          bgmVolume: 0.62,
          sfxGain: 1.0,
          enableAudio: true,
          coverCta: getDefaultCoverCtaProps("SocialBatteryContrast"),
        }}
      />
      <Composition
        id="DoorDashHabitTrap"
        component={DoorDashHabitTrap}
        durationInFrames={2040}
        fps={60}
        width={1080}
        height={1920}
        schema={DoorDashHabitTrapSchema}
        calculateMetadata={({ props }) => ({
          durationInFrames: Math.max(600, Math.round(props.durationSec * 60)),
        })}
        defaultProps={{
          durationSec: 34,
          hookTitle: "BOTH START WITH $600.",
          punchlineLine1: "CONVENIENCE TODAY",
          punchlineLine2: "COSTS FREEDOM TOMORROW.",
          bgmSrc: "audio/music/Walen - Dark Heart (freetouse.com).mp3",
          bgmStartSec: 14,
          bgmVolume: 0.46,
          enableAudio: true,
        }}
      />
      <Composition
        id="TwoAmDoomscrollTrap"
        component={TwoAmDoomscrollTrap}
        durationInFrames={1680}
        fps={60}
        width={1080}
        height={1920}
        schema={TwoAmDoomscrollTrapSchema}
        calculateMetadata={({ props }) => ({
          durationInFrames: Math.max(600, Math.round(props.durationSec * 60)),
        })}
        defaultProps={{
          durationSec: 28,
          hookTitle: "10 PM. 20% ENERGY LEFT.",
          punchlineLine1: "SCROLLING AT 2 AM",
          punchlineLine2: "STEALS YOUR TOMORROW.",
          bgmSrc: "audio/music/Walen - Dark Heart (freetouse.com).mp3",
          bgmStartSec: 19,
          bgmVolume: 0.46,
          enableAudio: true,
        }}
      />
      <Composition
        id="FourEasyPayments"
        component={FourEasyPayments}
        durationInFrames={2160}
        fps={60}
        width={1080}
        height={1920}
        schema={FourEasyPaymentsSchema}
        defaultProps={{
          hookTitle: "SAME $400. TWO CHOICES.",
          punchlineLine1: "FOUR EASY PAYMENTS",
          punchlineLine2: "BECOME ONE HEAVY CHAIN.",
          bgmSrc: "audio/music/Walen - Dark Heart (freetouse.com).mp3",
          bgmStartSec: 19,
          bgmVolume: 0.46,
          enableAudio: true,
        }}
      />
      <Composition
        id="StopWaitingForMonday"
        component={StopWaitingForMonday}
        durationInFrames={2400}
        fps={60}
        width={1080}
        height={1920}
        schema={StopWaitingForMondaySchema}
        defaultProps={{
          bpm: 120,
          topLabel: "MONDAY ONLY",
          bottomLabel: "SAME-DAY RESET",
          totalWeeks: 52,
          punchlineLine1: "STOP WAITING FOR",
          punchlineLine2: "MONDAY TO RESTART.",
          enableFilmGrain: true,
          enableAudio: true,
          musicSeed: 9,
          bgmStartSec: 12,
        }}
      />
      <Composition
        id="BuildFromStones"
        component={BuildFromStones}
        durationInFrames={2520}
        fps={60}
        width={1080}
        height={1920}
        schema={BuildFromStonesSchema}
        defaultProps={{
          bpm: 120,
          finalTowerMeters: 40,
          premiseHeader: "3 START. 1 FINISHES.",
          punchlineLine1: "Use the stones they throw",
          punchlineLine2: "to build your floor.",
          enableAudio: true,
          musicSeed: 7,
          bgmStartSec: 10,
        }}
      />
      <Composition
        id="JanuaryGymCrowd"
        component={JanuaryGymCrowd}
        durationInFrames={2640}
        fps={60}
        width={1080}
        height={1920}
        schema={JanuaryGymCrowdSchema}
        defaultProps={{
          bpm: 120,
          premiseHeader: "365 DAYS. 3 MINDSETS.",
          col1Label: "THE HYPE",
          col2Label: "THE PLANNER",
          col3Label: "THE SHOW-UP",
          punchlineTop: "The gym doesn't care",
          punchlineBottom: "about January.",
          enableFilmGrain: true,
          enableAudio: true,
          musicSeed: 3,
          bgmStartSec: 12,
        }}
      />
      <Composition
        id="CarLoanTrap"
        component={CarLoanTrap}
        durationInFrames={1920}
        fps={60}
        width={1080}
        height={1920}
        schema={CarLoanTrapSchema}
        defaultProps={{
          bpm: 120,
          monthlyPayment: 850,
          finalSavings: 78200,
          finalDebtReset: -52000,
          punchlineTop: "A nice car won't hide",
          punchlineBottom: "an empty bank account.",
          enableAudio: true,
          musicSeed: 5,
          bgmStartSec: 14,
        }}
      />
      <Composition
        id="LookingRichKeepsYouBroke"
        component={LookingRichKeepsYouBroke}
        durationInFrames={1440}
        fps={60}
        width={1080}
        height={1920}
        schema={LookingRichSchema}
        defaultProps={{
          bpm: 120,
          topLabel: "STATUS",
          bottomLabel: "COMPOUND",
          startAge: 25,
          endAge: 45,
          punchline: "LOOKING RICH KEEPS YOU BROKE.",
          enableFilmGrain: true,
          musicSeed: 11,
          bgmStartSec: 12,
          muteAudio: false,
        }}
      />
      <Composition
        id="OverthinkerVsDoerDemo"
        component={OverthinkerVsDoerDemo}
        durationInFrames={900}
        fps={60}
        width={1080}
        height={1920}
        schema={OverthinkerVsDoerSchema}
        defaultProps={{
          topLabel: "DOER",
          topSublabel: "IMPERFECT ACTION",
          bottomLabel: "OVERTHINKER",
          bottomSublabel: "ENDLESS PLANNING",
          startDay: 1,
          endDay: 100,
          punchlineLine1: "IDEAS DON'T ROLL.",
          punchlineLine2: "MOTION DOES.",
          doerAccent: COLORS.amber,
          overthinkerAccent: COLORS.coldBlue,
          bpm: 120,
          musicSeed: 7,
          bgmStartSec: 10,
          muteAudio: false,
        }}
      />
    </>
  );
};
