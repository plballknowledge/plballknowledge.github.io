// The real teams a Higher or lower run is up against, in the order they're met: striker, winger, midfielder, full back, centre-back,
// keeper. The tests check each one against the records: everyone played for that club that season, and the PFA teams are the real ones.
const squad = kind => (club, y, ...names) => ({ kind, y, title: `${club} ${season(y)}`, men: names.map(n => [n, club]) });
const champions = squad('champions'), side = squad('side');
const pfa = (y, ...men) => ({ kind: 'pfa', y, title: `the ${season(y)} PFA Team of the Year`, men });
const season = y => y === 1999 ? '1999–2000' : `${y}–${String((y + 1) % 100).padStart(2, '0')}`;

export const PFA = [
  pfa(1992, ['Alan Shearer', 'Blackburn'], ['Ryan Giggs', 'Man United'], ['Paul Ince', 'Man United'], ['Tony Dorigo', 'Leeds'], ['Paul McGrath', 'Aston Villa'], ['Peter Schmeichel', 'Man United']),
  pfa(1998, ['Dwight Yorke', 'Man United'], ['David Ginola', 'Tottenham'], ['Patrick Vieira', 'Arsenal'], ['Denis Irwin', 'Man United'], ['Jaap Stam', 'Man United'], ['Nigel Martyn', 'Leeds']),
  pfa(2001, ['Ruud van Nistelrooy', 'Man United'], ['Robert Pires', 'Arsenal'], ['Roy Keane', 'Man United'], ['Steve Finnan', 'Fulham'], ['Rio Ferdinand', 'Leeds'], ['Shay Given', 'Newcastle']),
  pfa(2004, ['Thierry Henry', 'Arsenal'], ['Arjen Robben', 'Chelsea'], ['Steven Gerrard', 'Liverpool'], ['Ashley Cole', 'Arsenal'], ['John Terry', 'Chelsea'], ['Petr Čech', 'Chelsea']),
  pfa(2008, ['Fernando Torres', 'Liverpool'], ['Cristiano Ronaldo', 'Man United'], ['Steven Gerrard', 'Liverpool'], ['Patrice Evra', 'Man United'], ['Nemanja Vidić', 'Man United'], ['Edwin van der Sar', 'Man United']),
  pfa(2012, ['Luis Suárez', 'Liverpool'], ['Gareth Bale', 'Tottenham'], ['Michael Carrick', 'Man United'], ['Pablo Zabaleta', 'Man City'], ['Rio Ferdinand', 'Man United'], ['David de Gea', 'Man United']),
  pfa(2018, ['Sergio Agüero', 'Man City'], ['Sadio Mané', 'Liverpool'], ['Fernandinho', 'Man City'], ['Andy Robertson', 'Liverpool'], ['Virgil van Dijk', 'Liverpool'], ['Ederson', 'Man City']),
  pfa(2022, ['Erling Haaland', 'Man City'], ['Bukayo Saka', 'Arsenal'], ['Rodri', 'Man City'], ['Kieran Trippier', 'Newcastle'], ['William Saliba', 'Arsenal'], ['Aaron Ramsdale', 'Arsenal']),
];
export const CHAMPIONS = [
  champions('Blackburn', 1994, 'Alan Shearer', 'Stuart Ripley', 'Tim Sherwood', 'Graeme Le Saux', 'Colin Hendry', 'Tim Flowers'),
  champions('Man United', 1998, 'Dwight Yorke', 'Ryan Giggs', 'Roy Keane', 'Gary Neville', 'Jaap Stam', 'Peter Schmeichel'),
  champions('Arsenal', 2003, 'Thierry Henry', 'Freddie Ljungberg', 'Gilberto Silva', 'Lauren', 'Kolo Touré', 'Jens Lehmann'),
  champions('Chelsea', 2004, 'Didier Drogba', 'Damien Duff', 'Claude Makélélé', 'Paulo Ferreira', 'John Terry', 'Petr Čech'),
  champions('Man United', 2007, 'Wayne Rooney', 'Cristiano Ronaldo', 'Owen Hargreaves', 'Patrice Evra', 'Nemanja Vidić', 'Edwin van der Sar'),
  champions('Man City', 2011, 'Edin Džeko', 'Adam Johnson', 'Nigel de Jong', 'Pablo Zabaleta', 'Vincent Kompany', 'Joe Hart'),
  champions('Leicester', 2015, 'Jamie Vardy', 'Riyad Mahrez', "N'Golo Kanté", 'Danny Simpson', 'Wes Morgan', 'Kasper Schmeichel'),
  champions('Liverpool', 2019, 'Roberto Firmino', 'Sadio Mané', 'Fabinho', 'Andy Robertson', 'Virgil van Dijk', 'Alisson Becker'),
];
// For shorter runs: sides people remember that didn't win the league.
export const SIDES = [
  side('Newcastle', 1995, 'Les Ferdinand', 'David Ginola', 'Rob Lee', 'Warren Barton', 'Philippe Albert', 'Shaka Hislop'),
  side('Leeds', 2000, 'Mark Viduka', 'Harry Kewell', 'Lee Bowyer', 'Ian Harte', 'Lucas Radebe', 'Nigel Martyn'),
  side('Bolton', 2004, 'Kevin Davies', 'El Hadji Diouf', 'Jay-Jay Okocha', 'Nicky Hunt', 'Bruno Ngotty', 'Jussi Jääskeläinen'),
  side('Blackburn', 2006, 'Benni McCarthy', 'Morten Gamst Pedersen', 'Robbie Savage', 'Lucas Neill', 'Christopher Samba', 'Brad Friedel'),
  side('Portsmouth', 2007, 'Nwankwo Kanu', 'Niko Kranjčar', 'Sulley Muntari', 'Glen Johnson', 'Sol Campbell', 'David James'),
  side('Everton', 2008, 'Louis Saha', 'Steven Pienaar', 'Tim Cahill', 'Leighton Baines', 'Phil Jagielka', 'Tim Howard'),
  side('Fulham', 2009, 'Bobby Zamora', 'Damien Duff', 'Danny Murphy', 'Paul Konchesky', 'Brede Hangeland', 'Mark Schwarzer'),
  side('Stoke', 2010, 'Kenwyne Jones', 'Matthew Etherington', 'Rory Delap', 'Andy Wilkinson', 'Ryan Shawcross', 'Asmir Begović'),
  side('Wolves', 2018, 'Raúl Jiménez', 'Diogo Jota', 'Rúben Neves', 'Matt Doherty', 'Conor Coady', 'Rui Patrício'),
];
// The better the run, the better the team it was against. r is a random number maker, so everyone with the same score meets the same team.
export const rivals = (right, r) => {
  const one = list => list[Math.floor(r() * list.length)];
  return right >= 14 ? one(PFA) : right >= 7 ? one(CHAMPIONS) : one(SIDES);
};
