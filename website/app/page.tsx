import LandingExperience from '../components/landing-experience';

type HomeProps = {
  searchParams: Promise<{ home?: string }>;
};

export default async function Home({ searchParams }: HomeProps) {
  const params = await searchParams;
  return <LandingExperience initialEntered={params.home === '1'} />;
}
