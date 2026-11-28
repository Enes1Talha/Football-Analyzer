-- Editorial catalog removal. Historical match results are retained.
begin;
delete from public.game_players where id='wd-Q192974';
delete from public.game_anagrams where player_name='Hakan Şükür';
delete from public.game_careers where id='wd-Q192974';
delete from public.game_more_less_questions where data->>'playerA'='Hakan Şükür' or data->>'playerB'='Hakan Şükür';
commit;
