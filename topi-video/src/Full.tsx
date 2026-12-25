import { Series, CalculateMetadataFunction, useVideoConfig } from "remotion";
import { Intro, Outro, IntroProps, introTiming, outroTiming } from "./Intro";
import { Listening, listeningMeta, ListeningProps } from "./Listening";

export type FullProps = ListeningProps & { intro: IntroProps };

export const fullMeta: CalculateMetadataFunction<FullProps> = async (args) => {
  const task = await listeningMeta(args as any);
  const props = { ...args.props, ...(task.props as ListeningProps) };
  return {
    props,
    durationInFrames:
      introTiming(props.intro.id).duration + task.durationInFrames! + outroTiming().duration,
  };
};

export const Full: React.FC<FullProps> = ({ intro, ...task }) => {
  const { durationInFrames } = useVideoConfig();
  const introLen = introTiming(intro.id).duration;
  const outroLen = outroTiming().duration;
  return (
    <Series>
      <Series.Sequence durationInFrames={introLen}><Intro {...intro} /></Series.Sequence>
      <Series.Sequence durationInFrames={durationInFrames - introLen - outroLen}><Listening {...task} /></Series.Sequence>
      <Series.Sequence durationInFrames={outroLen}><Outro mascot={false} /></Series.Sequence>
    </Series>
  );
};