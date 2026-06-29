import { prisma } from '@/lib/prisma';
import { LandingPageClient } from '@/components/LandingPageClient';

export const dynamic = 'force-dynamic';

export default async function Home() {
  // Fetch from DB
  const rawVotingEvents = await prisma.event.findMany({
    where: { type: 'voting', status: 'published' },
    include: { votingEvent: { include: { categories: true } } },
    take: 6,
    orderBy: { createdAt: 'desc' }
  });

  const rawTicketEvents = await prisma.event.findMany({
    where: { type: 'ticket', status: 'published' },
    include: { ticketEvent: { include: { categories: true } } },
    take: 6,
    orderBy: { createdAt: 'desc' }
  });

  // Transform data
  const votingEvents = rawVotingEvents.map(event => {
    const minVotePrice = (event.votingEvent?.categories?.length ?? 0) > 0 
      ? Math.min(...event.votingEvent!.categories.map((c: any) => Number(c.pricePerVote))) 
      : 0;

    return {
      id: event.id,
      title: event.title,
      date: `Berakhir: ${event.endDate.toLocaleDateString('id-ID')}`,
      price: minVotePrice > 0 ? `Mulai Rp ${minVotePrice.toLocaleString('id-ID')} / vote` : 'TBA',
    };
  });

  const ticketEvents = rawTicketEvents.map(event => {
    const minPrice = (event.ticketEvent?.categories?.length ?? 0) > 0 
      ? Math.min(...event.ticketEvent!.categories.map((c: any) => Number(c.price))) 
      : 0;

    return {
      id: event.id,
      title: event.title,
      date: `${event.startDate.toLocaleDateString('id-ID')} - ${event.ticketEvent?.location || ''}`,
      price: minPrice > 0 ? `Mulai Rp ${minPrice.toLocaleString('id-ID')}` : 'Gratis',
    }
  });

  return <LandingPageClient votingEvents={votingEvents} ticketEvents={ticketEvents} />;
}
