/*
 * Wiring of the nerve ring, the brain of the worm Caenorhabditis elegans, in its dauer stage: 179 neurons
 * and 1628 connected pairs. Source: H. Yim, D. T. Choe, J. A. Bae et al., "Comparative connectomics of
 * dauer reveals developmental plasticity", Nature Communications 15 (2024) 1546, Supplementary Data 3,
 * sheet "Dauer" (https://doi.org/10.1038/s41467-024-45943-3), retrieved 2026-12-25. Copyright the authors;
 * licensed under Creative Commons Attribution 4.0 (https://creativecommons.org/licenses/by/4.0/), and not
 * under the licence of the rest of the repository.
 *
 * Changes made: connections to muscles and glia, and the one neuron without any connection to another, are
 * left out; the two directions between a pair are added together; the size of a connection is rounded to
 * units of 100,000 of the source, and is at least 1. The kind of each neuron (s sensory, i interneuron,
 * m motor) is not from that table. It is the usual classification, with one kind for each cell.
 */
export const NEURONS =
  'ADAL:i ADAR:i ADEL:s ADER:s ADFL:s ADFR:s ADLL:s ADLR:s AFDL:s AFDR:s AIAL:i AIAR:i AIBL:i AIBR:i AIML:i AIMR:i AINL:i AINR:i AIYL:i AIYR:i AIZL:i AIZR:i ALA:i ALML:s ALM'
  + 'R:s ALNL:s ALNR:s AQR:s ASEL:s ASER:s ASGL:s ASGR:s ASHL:s ASHR:s ASIL:s ASIR:s ASJL:s ASJR:s ASKL:s ASKR:s AUAL:i AUAR:i AVAL:i AVAR:i AVBL:i AVBR:i AVDL:i AVDR:i AVEL:i'
  + ' AVER:i AVFL:i AVFR:i AVHL:i AVHR:i AVJL:i AVJR:i AVKL:i AVKR:i AVL:i AVM:s AWAL:s AWAR:s AWBL:s AWBR:s AWCL:s AWCR:s BAGL:s BAGR:s BDUL:i BDUR:i CEPDL:s CEPDR:s CEPVL:s '
  + 'CEPVR:s DVA:s DVC:i FLPL:s FLPR:s HSNR:m IL1DL:s IL1DR:s IL1L:s IL1R:s IL1VL:s IL1VR:s IL2DL:s IL2DR:s IL2L:s IL2R:s IL2VL:s IL2VR:s OLLL:s OLLR:s OLQDL:s OLQDR:s OLQVL:s'
  + ' OLQVR:s PLNL:s PLNR:s PVCL:i PVCR:i PVNL:i PVNR:i PVPL:i PVPR:i PVQL:i PVQR:i PVR:i PVT:i RIAL:i RIAR:i RIBL:i RIBR:i RICL:i RICR:i RID:i RIFL:i RIFR:i RIGL:i RIGR:i RIH'
  + ':i RIML:i RIMR:i RIPL:i RIPR:i RIR:i RIS:i RIVL:m RIVR:m RMDDL:m RMDDR:m RMDL:m RMDR:m RMDVL:m RMDVR:m RMED:m RMEL:m RMER:m RMEV:m RMFL:i RMFR:i RMGL:i RMGR:i RMHL:m RMHR'
  + ':m SAADL:i SAADR:i SAAVL:i SAAVR:i SDQL:s SDQR:s SIADL:m SIADR:m SIAVL:m SIAVR:m SIBDL:m SIBDR:m SIBVL:m SIBVR:m SMBDL:m SMBDR:m SMBVL:m SMBVR:m SMDDL:m SMDDR:m SMDVL:m S'
  + 'MDVR:m URADL:m URADR:m URAVL:m URAVR:m URBL:i URBR:i URXL:s URXR:s URYDL:s URYDR:s URYVL:s URYVR:s';

/** Later neighbours of each neuron, each with the size of the connection, packed as described at unpackEdges. */
export const SYNAPSES =
  '4:1 2:1 4:d 2:2 b:1 4:1 1:1 4:b a:2 2:g 1:4 1:4 1:3 3:1 3:2 2:4 7:1 3:1 7:2 5:1 m:1 4:1 a:6 1:3 2:3 5:a t:1 9:2 c:1 2:1 2:1,6:1 4:8 1:1 1:1 b:1 3:1 6:3 9:1 1:a 1:7 1:o 1:'
  + '1 1:1 5:2 2:9 9:1 8:1 2:1 1:1 m:1 e:3 3:1 1:1 3:7 5:2 n:1 2:1 1:2 2:1 9:1 d:1,1:1 j:1 3:1 2:1 l:1 3:1 j:1 7:1 4:1 1e:7 6:3 7:1 r:3,l:1 i:1 1:1 x:1 1:1 b:1 18:2 4:3 7:1 t:'
  + '1,4:1 9:1 1:2 2:r 9:3 3:2 b:1 a:1 1:1 6:2 2:2 c:1 z:b 2:1 5:1 9:3 s:1 8:1 c:1,4:2 6:8 4:1 2:k 7:1 5:1 8:2 b:3 2:2 1:1 6:1 2:4 1:1 o:1 m:8 7:1 5:1 2:1 1:1 x:1 4:2,4:h 1:4 '
  + '1:3 g:1 4:5 6:4 4:3 4:2 1:3 7:3 6:1 4:1 1:1,4:i 2:8 9:3 7:1 4:2 2:1 4:5 4:3 3:5 f:2 4:3 2p:2,8:1 1:7 1:27 2:1 8:4 1:8 b:1 k:5 2:2 3:1,7:c 3:1k 2:1 7:1 1:1 c:1 k:2 2:1 1:2'
  + ',2:1b 2:a 2:1 4:e 2:1 6:2 4:1d 2:2 4:u m:1 2:1 2:9 1:h 14:3 b:c,2:s 2:5 6:6 8:6 2:1 2:1t 4:1 2:e 7:1 f:2 2:3 1:3 1:s 15:4 b:c,1:1 1:a 6:6 1:f 7:h 1:4 3:6 6:2 2:1 2:3 2:y '
  + '4:3 1:4 d:2 2:2 1:b 1:4 8:1 1:2 f:1 e:1 4:1 4:t 7:1 3:12 5:1 f:2 3:3 1:1 6:1 c:f 2:1 a:1,2:5 5:b 1:1 7:4 1:e 4:5 a:5 2:f 3:5 1:3 7:1 1:1 5:1 3:8 2:1 7:2 1:2 e:1 e:2 8:v a'
  + ':h 1:1 4:1 d:1 7:1 2:1 1:4 2:1 8:1 4:g 1:2 1:1 a:1,9:2 5:4 2:1 2:5 4:1 2:c 8:2 1:4 1:3 2:1 1:2 3:1 b:1 g:1 o:1 b:2 1j:2 2:1 2:1,g:1 2:1 6:a 6:2 1:7 1:5 2:3 1:1 1:1 4:4 8:'
  + '1 1i:1 12:1 4:1 d:a,c:1 d:3 n:1 2:f m:1 o:6 s:5,n:4 q:3 1:r 18:5 1:3 3:2 o:5,1:1 1:z 1:3 7:9 1:k b:6 k:4 2:1 2:1c 1:e 9:1 d:7 m:s 1:1 1:k e:1,1:3 1:i 7:9 1:y c:4 k:9 2:1 '
  + '1:m 1:8 19:n 2:8 8:2 5:1,8:6 1:1 b:1 1:1 8:2 b:s 2:2 2:1 1:4 9:c z:p 1:9 6:1 2:9 2:6 1:8 4:1 x:1 1:3 1:3 1:b 1:3 1:1,7:2 1:2 j:3 d:5 1:1 1:6 1:2 1:1 9:4 10:19 8:1 1:8 1:9'
  + ' 2:8 12:9 2:a,c:1 2:1 1:2 1:4 1:b 9:3 1:9 2:3 2:1 1g:1 1:1,l:1 8:1 3:1 4:1 9:4 2:7 2:m 6:1 l:c 2:2 6:1 8:1 1:1 p:1 8:2 o:3,m:1 1:1 8:1 4:2 a:1 2:4 2:b 5:1 m:k 1:1 g:1 1l:'
  + '1,i:4 e:1 1p:a 4:6 6:3 d:1 3:1 3:l 5:1 4:1 4:8 4:2 2:1,u:1 1r:4 2:1 6:3 f:2 1:1 3:1 2:i b:6 4:1 2:4,f:d 1:c 1:6 1:8 1:1 1:1 6:1 d:1 1:1 7:4 p:a 1:a 3:1 1:1 l:3 q:1 2:1 3:'
  + '1 1:3 1:1 3:1,1:1 1:1 2:1 2:1 4:1 m:8 2:1 2:5 1a:2 f:5 n:1,4:1 r:1 1:9 3:1 1:6 15:1 j:a,4:3x 2:3 2:1 q:2 1:1,4:3p 2:1 2:1 p:1 1:6,a:i 1:1 1:2 2:c 1:b 3:1 4:8 1:5 5:1 2:1 '
  + '6:5 1:1 x:1 3:1 4:3 7:2 5:2 2:4 1g:1,6:1 4:2 3:d 1:3 7:2 1:8 5:1 1:2 2:3 6:6 h:3 k:1 8:1 3:9 7:1 12:1,1:1 t:1 1:1,t:1,2:6 1v:h q:1,2:6 c:1 m:1 x:k i:1 8:1 14:1,c:2 4:4 1f'
  + ':4,g:a 11:1 e:2,1:1 1:4 6:1 1:2 h:1 6:1 3:1 c:3 1:1 l:q 2:f 1:4 1p:c 2:1,2:5 5:6 1:3 h:1 1:1 6:1 1:2 e:2 m:i 1:8 1:j d:1 1d:7,b:1 2:5 c:6 7:5 1:6 1:4 1:4 y:2 u:1 2:1 2:6 '
  + '1:2 1:8 v:3,1:1 8:1 2:5 c:4 9:4 1:c 1:3 n:3 3:1 9:1 1:2 u:1 2:1 1:3 2:a 1:1 n:1 3:1 2:2 1:1,8:1 1:3 1:1 1:8 4:6 9:2 4:1 1:1 1:1 4:3 l:2 1:3 1:1 2:5 1:5 3:3 1:1 5:17 1:t 2'
  + ':c 1:2 4:7 1:5 s:3 l:7 4:1 1:1 2:4,4:1 3:4 2:7 1:1 2:1 2:1 8:6 4:3 2:1 1:1 2:a 1:2 1:9 7:1 1:1 d:6 1:4 1:1 2:4 1:4 3:8 6:12 1:1d 2:2 1:3 4:5 l:1 8:5 9:2 d:a 6:1,6:2 2:3 5'
  + ':2 15:7 4:1 f:1 q:1 q:1 4:3 3:3,4:1 4:2 4:1 f:2 c:1 d:2 4:1 1:1 h:1 k:1,3:1 k:a 2:2 1:h i:q 4:3 3:4 c:4 1:4 6:9 1:1 6:2 1:7 f:1 m:1 a:d 3:3 2:1,7:1 e:4 2:8 2:i f:2 2:21 2'
  + ':2 2:3 5:2 b:6 1:1 2:2 4:5 1:2 7:9 g:1 7:2 f:1 a:4 1:1 2:1,1:1 2:1 7:1 8:1 a:1 o:2 3:3 b:1 p:1 k:1 b:1,4:1 4:1 a:1 i:1 4:1 f:2 a:1 7:3 i:1 v:1 2:1,2:7 7:2 1:1 6:2 2:1 4:1'
  + ' p:1 1:2 g:1 1:2 5:1 2:1 1:1,2:3 j:2 c:1 h:1 e:1 4:1 4:2 10:1 c:2 1:1,5:2 2:6 7:1 1:1 9:2 i:1 3:3 1:5 4:2 3:5 7:a 2:5 1:1 16:1,4:5 1:1 1:1 7:4 a:2 8:1 d:1 8:6 6:1 4:1 o:2'
  + ',1:4 i:1 x:5 5:2 5:2 1:13 2:3 1:4 4:4 1:1 4:9 1:3 7:1 1:2 b:1 8:1 2:2 2:2 1:1 1:1 1:1,1:1 h:1 e:1 8:1 b:4 a:z 1:1 2:2 1:1 4:1 2:1 4:7 7:9 1:1 5:1 2:1 d:1 4:2,h:1 x:1 i:1 '
  + 'd:1,j:1 l:9 1:3 1:3 1:1 1:1 4:1 8:3 6:1 10:1 1:1,2:5 3:2 3:1 11:1 b:2 9:7,2:4 17:1 b:1 7:3,1b:7 7:3 8:1 1:1 10:1,27:2,1:b 1o:4,1o:1,1:1 17:f 2:p 3:9 4:8 1:4 5:5 f:3,5:1 3'
  + ':6 y:s 2:q 4:2 3:x 2:1 5:6 e:4,a:1 n:2 4:1 b:3 5:2 2:1 1:1,w:1 1:1 4:6 b:3 6:1 1:4 i:1,9:1 c:n 2:1 g:1 2:3 2:k 1:d 6:3 6:3 4:3 3:5 1:1 6:7 3:1 1:a 8:b 5:2 3:7 4:6 7:7,7:3'
  + ' e:a 2:1 g:1 3:9 1:r 6:1 6:2 3:1 2:2 1:1 2:3 5:1 3:3 1:3 1:5 7:2 3:1 5:6 4:6 9:7,b:1 8:i 4:1 6:2 6:1 2:1 2:1 2:e 1:b c:2 3:4 3:1 8:1 1:1 2:2 1:2 9:6 2:1 3:1 3:6 5:1 5:1 2'
  + ':1,5:1 6:1 6:1 2:4 4:1 5:1 6:1 3:1 2:1 1:6 1:k c:1 4:2 d:2 1:2 a:4 8:2 3:1 7:3,3:1 q:1 1:1 f:1 1:1 5:1 p:3 3:1 6:1 1:3 1:1 1:4,1:1 9:7 1:3 1:7 1:1 1:3 j:5 1:a 2:e 1:8 6:i'
  + ' 1:7 1:g 5:1 d:1 7:1 u:1 2:1 1:1,1:1 1f:1 l:1 1:1,,n:2 1:1 5:2 9:1 7:1 1:6 v:2,4:3 2:1 6:4 2:1 k:1 a:1 7:1 3:c 3:8 8:6 k:7 3:k 4:3,6:1 6:4 s:1 4:2 5:2 5:b 3:2 6:6 k:2 5:1'
  + ' 4:6,2:3 8:1 j:2 3:u 1:b f:4 1:1 1:4 1:x 1:2 1:2 6:3 4:r 9:1 g:1 2:1 2:2,2:1 4:2 p:m 1:k c:1 4:3 1:1d 1:1 1:1 1:1 4:1 1:1 4:l r:4 4:1,6:1 2:5 4:1 c:1 d:1 3:7 6:7 4:1 1:2 '
  + '2:8 8:8 p:4 2:j 6:1,6:1 2:4 4:1 b:4 h:4 6:h 3:5 4:2 1:1 5:5 r:4 2:b 6:2,x:8 2:6 7:1 8:1 c:2 s:1,8:1 p:4 1:8 4:5 b:1 3:1 9:7 1:4 g:1 4:3,2:4 2:1 2:1 2:4 p:15 g:1 1:1 y:2 2'
  + ':1,2:6 2:1 4:1 g:2 8:g 2:1 2:1 c:1 y:1 2:3 2:1 4:1,2:1 i:2 2:1 7:b 2:2 3:1 6:1 8:1 14:1,6:1 e:1 9:a 1:2 4:1 3:1 9:1 2:1 w:2 8:1,1:1 1:1 2:4 g:10 i:d 3:5 1:e 2:5 1:2 2:2 6'
  + ':2 j:1 1:b 1:5 1:s 5:1 4:1 2:1,2:1 2:2 g:e i:2 4:h 1:7 a:2 i:9 1:3 1:g 7:3 3:1 3:2,i:1 2:2 1:9 6:6 a:c 3:5 3:1 7:c e:h 3:1,i:2 1:3 7:4 9:l 5:4 9:7 1:4 e:9 1:1 g:3,g:3 2:a'
  + ' 7:8 6:1 8:h 9:4 a:2 2:c,2:1 a:1 4:1 2:g 6:3 d:f a:1 1:3 a:8 2:8 6:4 a:2 6:1,l:4 a:2 6:1 7:2 3:1 1:c g:8 5:1,m:1 7:1 f:2 4:d g:7 3:2,4:5 4:1 8:2 6:c,4:1 12:1,f:1 8:2,e:2,'
  + 'd:1 2:3 3:1 1g:1,9:3 4:1 2:6 1j:1,i:6 i:1,i:5 i:2,7:1 9:1 1:5 q:1,3:3 7:2 9:1 1:1 8:1 3:7 1:8 3:3 1:1,1:14 1:4 7:1 2:1 1:1 4:a 2:5 1:2 1:i 1:p 1:1c 1:1c 1:s 1:m 5:2 3:1 9'
  + ':1 1:2 1:1 1:4 9:1r 1:1u 1:s 1:17 7:b,2:1 7:1 1:b 5:4 2:3 1:4 1:f 1:k 1:j 1:11 1:n 1:q 7:1 a:8 1:7 1:5 2:1 8:f 1:14 1:1h 1:w 8:a,7:4 3:2 1:3 4:g 12:2 2:1 3:1 6:1,7:5 1:1 '
  + '1:2 1:6 4:4 13:2 d:1,1:2 7:1 m:3 7:1 6:2 5:2 2:3 1:1 2:1 5:1 4:1 3:4,d:1 f:1 1:1 e:1 2:1 e:1 1:1 2:1 1:1,q:1 5:3,1:1 4:3 3:2 h:2 8:1,5:3 2:1 1:1 h:1,1:1 2:1 4:9 e:2 5:q t'
  + ':p,6:8 i:i v:u 2:1 2:1,1:5 2:7 1:2 2:1 1:1 1:7 7:1 1:2 3:1 m:2 c:2 1:9 1:5 2:5 1:1,5:1 5:d 1:s 7:1 3:1 3:b 1:2 1:2 1:a f:d 1:4 1:6 1:3 9:1,4:3 5:v 1:a 6:1 2:1 1:1 4:8 1:2'
  + ' 1:8 1:4 f:1 1:b 1:3 1:f c:1,e:1 u:3 2:3,18:4 2:5 2:1,1c:5 1:1,5:3 1:7 3:4 1:4 d:6 e:3 1:5 1:1 1:1,1:3 5:1 d:9 8:1 8:1,4:5 b:1 2:f 3:1 1:1 4:1 7:1 3:2 1:1 2:4,1:1 1:1 1:2'
  + ' 2:1e 1:2 1:1 2:j 5:1 1:1 f:2 9:4 1:5 7:1 1:5,1:1 1:2 1:16 5:1 3:1 3:1 g:3 7:1 8:1 3:1,1:h 5:1 2:6 1:b 1:1 1:3 1:2 1:8 r:k,1:2 3:2 1:4 2:m 1:6 1:6 2:9 1:6 d:2 6:1 1:1 7:1'
  + ' 1:8,1:1 1:f 6:6 1:1 1:1 1:1 g:1 3:1 4:4 2:1 6:1,1:6 6:1 1:3 1:1 i:1 7:1 1:2 7:2 1:2,1:2 2:1 l:l 1:q 3:6 1:4 1:1 1:9 2:5 1:1 1:4,2:1 5:1 o:3 1:1 1:4 1:2,3:1 4:1 o:4 1:1 1'
  + ':4 2:1,n:3 1:8 1:1 1:3 1:a 1:8 1:1 1:1 1:7 1:8 7:1,3:5 1:9 2:1 1:3 2:1,1:3 3:b 1:1 2:1 h:1 7:2,2:2 3:1 r:1,3:4 d:1 7:5 9:1,1:1 e:1 1:1 5:1 4:1 4:1,r:1,1:1 8:1 7:5 g:1,g:7'
  + ' g:2,d:6 4:2 1:2,b:8 4:4,1:1 d:1,,,c:1,,,4:1 h:1,j:1,2:1,1:1,1:1 3:1 9:1,b:1,,a:1,1:1 2:g 3:2 7:3,1:c a:1,,,4:3 4:1,4:7 4:1,8:1,2:2,4:1,,,,,,,';
