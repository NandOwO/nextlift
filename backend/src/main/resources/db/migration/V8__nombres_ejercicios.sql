-- Corrige los 186 nombres que la traduccion automatica dejo rotos.
--
-- El catalogo original venia con nombres en espanol cortados a media frase
-- ("Pullover en balon de ejercicio con mancuernas en") y con lo que el
-- traductor no supo resolver metido entre parentesis ("Caminando inclinado
-- en (treadmill)"). Eran 186 de 1324, y salian asi en el selector de
-- ejercicios, en las rutinas generadas y en el historial.
--
-- El nombre en ingles estaba intacto en las 1324 filas, asi que estos se
-- han retraducido desde ahi, con vocabulario coherente para todo el
-- catalogo: mancuernas, barra, polea, fitball, pesa rusa, multipower.
--
-- Se referencia por external_id, que es unico y estable, y no por el id
-- de la fila: si algun dia se vuelve a sembrar el catalogo, los uuid
-- cambian y esta migracion dejaria de encontrar nada en silencio.

-- assisted lying gluteus and piriformis stretch
UPDATE exercises SET name_es = 'Estiramiento asistido de glúteo y piriforme tumbado' WHERE external_id = '1710';
-- assisted seated pectoralis major stretch with stability ball
UPDATE exercises SET name_es = 'Estiramiento asistido de pectoral mayor sentado con fitball' WHERE external_id = '1716';
-- assisted standing triceps extension (with towel)
UPDATE exercises SET name_es = 'Extensión de tríceps de pie asistida con toalla' WHERE external_id = '0018';
-- back and forth step
UPDATE exercises SET name_es = 'Paso adelante y atrás' WHERE external_id = '3672';
-- back extension on exercise ball
UPDATE exercises SET name_es = 'Extensión de espalda en fitball' WHERE external_id = '1314';
-- band pull through
UPDATE exercises SET name_es = 'Pull through con banda' WHERE external_id = '0991';
-- barbell biceps curl (with arm blaster)
UPDATE exercises SET name_es = 'Curl de bíceps con barra y arm blaster' WHERE external_id = '2407';
-- barbell clean and press
UPDATE exercises SET name_es = 'Cargada y press con barra' WHERE external_id = '0028';
-- barbell decline close grip to skull press
UPDATE exercises SET name_es = 'Press francés declinado con barra y agarre cerrado' WHERE external_id = '0035';
-- barbell front raise and pullover
UPDATE exercises SET name_es = 'Elevación frontal y pullover con barra' WHERE external_id = '0040';
-- barbell glute bridge two legs on bench (male)
UPDATE exercises SET name_es = 'Puente de glúteos con barra y ambas piernas en banco' WHERE external_id = '3562';
-- barbell lying lifting (on hip)
UPDATE exercises SET name_es = 'Elevación de barra tumbado sobre la cadera' WHERE external_id = '0058';
-- barbell pullover to press
UPDATE exercises SET name_es = 'Pullover a press con barra' WHERE external_id = '0022';
-- barbell seated close grip behind neck triceps extension
UPDATE exercises SET name_es = 'Extensión de tríceps sentado tras nuca con barra y agarre cerrado' WHERE external_id = '1718';
-- barbell squat (on knees)
UPDATE exercises SET name_es = 'Sentadilla con barra de rodillas' WHERE external_id = '0102';
-- barbell standing front raise over head
UPDATE exercises SET name_es = 'Elevación frontal con barra por encima de la cabeza' WHERE external_id = '0107';
-- bench dip on floor
UPDATE exercises SET name_es = 'Fondo de tríceps en banco con los pies en el suelo' WHERE external_id = '1399';
-- bodyweight squatting row (with towel)
UPDATE exercises SET name_es = 'Remo en sentadilla con peso corporal y toalla' WHERE external_id = '3167';
-- bodyweight standing one arm row (with towel)
UPDATE exercises SET name_es = 'Remo a un brazo de pie con peso corporal y toalla' WHERE external_id = '3161';
-- bodyweight standing row (with towel)
UPDATE exercises SET name_es = 'Remo de pie con peso corporal y toalla' WHERE external_id = '3165';
-- cable concentration extension (on knee)
UPDATE exercises SET name_es = 'Extensión concentrada en polea apoyado en la rodilla' WHERE external_id = '0152';
-- cable hammer curl (with rope)
UPDATE exercises SET name_es = 'Curl martillo en polea con cuerda' WHERE external_id = '0165';
-- cable incline fly (on stability ball)
UPDATE exercises SET name_es = 'Apertura inclinada en polea sobre fitball' WHERE external_id = '0170';
-- cable kneeling rear delt row (with rope) (male)
UPDATE exercises SET name_es = 'Remo de deltoides posterior de rodillas en polea con cuerda' WHERE external_id = '3697';
-- cable lateral pulldown (with rope attachment)
UPDATE exercises SET name_es = 'Jalón dorsal en polea con cuerda' WHERE external_id = '0177';
-- cable lateral pulldown with v-bar
UPDATE exercises SET name_es = 'Jalón dorsal en polea con barra V' WHERE external_id = '2616';
-- cable lying extension pullover (with rope attachment)
UPDATE exercises SET name_es = 'Pullover con extensión tumbado en polea con cuerda' WHERE external_id = '0184';
-- cable one arm fly on exercise ball
UPDATE exercises SET name_es = 'Apertura a un brazo en polea sobre fitball' WHERE external_id = '1263';
-- cable one arm incline fly on exercise ball
UPDATE exercises SET name_es = 'Apertura inclinada a un brazo en polea sobre fitball' WHERE external_id = '1264';
-- cable one arm incline press on exercise ball
UPDATE exercises SET name_es = 'Press inclinado a un brazo en polea sobre fitball' WHERE external_id = '1266';
-- cable one arm press on exercise ball
UPDATE exercises SET name_es = 'Press a un brazo en polea sobre fitball' WHERE external_id = '1267';
-- cable overhead curl on exercise ball
UPDATE exercises SET name_es = 'Curl por encima de la cabeza en polea sobre fitball' WHERE external_id = '1637';
-- cable press on exercise ball
UPDATE exercises SET name_es = 'Press en polea sobre fitball' WHERE external_id = '1268';
-- cable pull through (with rope)
UPDATE exercises SET name_es = 'Pull through en polea con cuerda' WHERE external_id = '0196';
-- cable pushdown (with rope attachment)
UPDATE exercises SET name_es = 'Extensión de tríceps en polea con cuerda' WHERE external_id = '0200';
-- cable rear delt row (with rope)
UPDATE exercises SET name_es = 'Remo de deltoides posterior en polea con cuerda' WHERE external_id = '0203';
-- cable rope lying on floor tricep extension
UPDATE exercises SET name_es = 'Extensión de tríceps tumbado en el suelo con cuerda en polea' WHERE external_id = '1726';
-- cable russian twists (on stability ball)
UPDATE exercises SET name_es = 'Giro ruso en polea sobre fitball' WHERE external_id = '0211';
-- cable squat row (with rope attachment)
UPDATE exercises SET name_es = 'Remo en sentadilla en polea con cuerda' WHERE external_id = '1717';
-- cable standing crunch (with rope attachment)
UPDATE exercises SET name_es = 'Crunch de pie en polea con cuerda' WHERE external_id = '0874';
-- cable standing pulldown (with rope)
UPDATE exercises SET name_es = 'Jalón de pie en polea con cuerda' WHERE external_id = '0232';
-- cable standing rear delt row (with rope)
UPDATE exercises SET name_es = 'Remo de deltoides posterior de pie en polea con cuerda' WHERE external_id = '0233';
-- cable straight arm pulldown (with rope)
UPDATE exercises SET name_es = 'Jalón con brazos rectos en polea con cuerda' WHERE external_id = '0237';
-- cable triceps pushdown (v-bar) (with arm blaster)
UPDATE exercises SET name_es = 'Extensión de tríceps en polea con barra V y arm blaster' WHERE external_id = '2405';
-- cable two arm curl on incline bench
UPDATE exercises SET name_es = 'Curl a dos brazos en polea en banco inclinado' WHERE external_id = '1645';
-- cable wide grip rear pulldown behind neck
UPDATE exercises SET name_es = 'Jalón tras nuca en polea con agarre ancho' WHERE external_id = '1325';
-- calf push stretch with hands against wall
UPDATE exercises SET name_es = 'Estiramiento de pantorrilla empujando la pared con las manos' WHERE external_id = '1407';
-- calf stretch with hands against wall
UPDATE exercises SET name_es = 'Estiramiento de pantorrilla con las manos en la pared' WHERE external_id = '1377';
-- calf stretch with rope
UPDATE exercises SET name_es = 'Estiramiento de pantorrilla con cuerda' WHERE external_id = '1378';
-- chest and front of shoulder stretch
UPDATE exercises SET name_es = 'Estiramiento de pecho y parte frontal del hombro' WHERE external_id = '1271';
-- chest dip (on dip-pull-up cage)
UPDATE exercises SET name_es = 'Fondo de pecho en jaula de fondos y dominadas' WHERE external_id = '1430';
-- chest dip on straight bar
UPDATE exercises SET name_es = 'Fondo de pecho en barra recta' WHERE external_id = '2462';
-- chest stretch with exercise ball
UPDATE exercises SET name_es = 'Estiramiento de pecho con fitball' WHERE external_id = '1272';
-- close-grip push-up (on knees)
UPDATE exercises SET name_es = 'Flexión con agarre cerrado de rodillas' WHERE external_id = '2398';
-- crunch (on stability ball, arms straight)
UPDATE exercises SET name_es = 'Crunch en fitball con los brazos estirados' WHERE external_id = '0272';
-- crunch (on stability ball)
UPDATE exercises SET name_es = 'Crunch en fitball' WHERE external_id = '0271';
-- dumbbell alternate biceps curl (with arm blaster)
UPDATE exercises SET name_es = 'Curl de bíceps alterno con mancuernas y arm blaster' WHERE external_id = '2403';
-- dumbbell alternating bicep curl with leg raised on exercise ball
UPDATE exercises SET name_es = 'Curl de bíceps alterno con mancuernas y pierna elevada sobre fitball' WHERE external_id = '1649';
-- dumbbell alternating seated bicep curl on exercise ball
UPDATE exercises SET name_es = 'Curl de bíceps alterno sentado con mancuernas sobre fitball' WHERE external_id = '1650';
-- dumbbell bicep curl lunge with bowling motion
UPDATE exercises SET name_es = 'Curl de bíceps con mancuernas en zancada con movimiento de bolos' WHERE external_id = '1651';
-- dumbbell bicep curl on exercise ball with leg raised
UPDATE exercises SET name_es = 'Curl de bíceps con mancuernas sobre fitball con pierna elevada' WHERE external_id = '1652';
-- dumbbell bicep curl with stork stance
UPDATE exercises SET name_es = 'Curl de bíceps con mancuernas en apoyo a una pierna' WHERE external_id = '1653';
-- dumbbell biceps curl (with arm blaster)
UPDATE exercises SET name_es = 'Curl de bíceps con mancuernas y arm blaster' WHERE external_id = '2401';
-- dumbbell biceps curl v sit on bosu ball
UPDATE exercises SET name_es = 'Curl de bíceps con mancuernas en V-sit sobre bosu' WHERE external_id = '1656';
-- dumbbell fly on exercise ball
UPDATE exercises SET name_es = 'Apertura con mancuernas sobre fitball' WHERE external_id = '1277';
-- dumbbell hammer curl on exercise ball
UPDATE exercises SET name_es = 'Curl martillo con mancuernas sobre fitball' WHERE external_id = '1659';
-- dumbbell hammer curls (with arm blaster)
UPDATE exercises SET name_es = 'Curl martillo con mancuernas y arm blaster' WHERE external_id = '2402';
-- dumbbell incline fly on exercise ball
UPDATE exercises SET name_es = 'Apertura inclinada con mancuernas sobre fitball' WHERE external_id = '1278';
-- dumbbell incline hammer press on exercise ball
UPDATE exercises SET name_es = 'Press martillo inclinado con mancuernas sobre fitball' WHERE external_id = '1618';
-- dumbbell incline one arm fly on exercise ball
UPDATE exercises SET name_es = 'Apertura inclinada a un brazo con mancuerna sobre fitball' WHERE external_id = '1280';
-- dumbbell incline one arm hammer press on exercise ball
UPDATE exercises SET name_es = 'Press martillo inclinado a un brazo con mancuerna sobre fitball' WHERE external_id = '1620';
-- dumbbell incline one arm press on exercise ball
UPDATE exercises SET name_es = 'Press inclinado a un brazo con mancuerna sobre fitball' WHERE external_id = '1282';
-- dumbbell incline press on exercise ball
UPDATE exercises SET name_es = 'Press inclinado con mancuernas sobre fitball' WHERE external_id = '1283';
-- dumbbell kickbacks on exercise ball
UPDATE exercises SET name_es = 'Patada de tríceps con mancuernas sobre fitball' WHERE external_id = '1734';
-- dumbbell lateral to front raise
UPDATE exercises SET name_es = 'Elevación lateral a frontal con mancuernas' WHERE external_id = '0335';
-- dumbbell lunge with bicep curl
UPDATE exercises SET name_es = 'Zancada con curl de bíceps con mancuernas' WHERE external_id = '1658';
-- dumbbell lying on floor rear delt raise
UPDATE exercises SET name_es = 'Elevación de deltoides posterior tumbado en el suelo con mancuernas' WHERE external_id = '2470';
-- dumbbell lying pronation on floor
UPDATE exercises SET name_es = 'Pronación de muñeca tumbado en el suelo con mancuerna' WHERE external_id = '2705';
-- dumbbell lying pullover on exercise ball
UPDATE exercises SET name_es = 'Pullover tumbado con mancuerna sobre fitball' WHERE external_id = '1284';
-- dumbbell lying supination on floor
UPDATE exercises SET name_es = 'Supinación de muñeca tumbado en el suelo con mancuerna' WHERE external_id = '2706';
-- dumbbell one arm chest fly on exercise ball
UPDATE exercises SET name_es = 'Apertura de pecho a un brazo con mancuerna sobre fitball' WHERE external_id = '1286';
-- dumbbell one arm concentration curl (on stability ball)
UPDATE exercises SET name_es = 'Curl concentrado a un brazo con mancuerna sobre fitball' WHERE external_id = '0353';
-- dumbbell one arm fly on exercise ball
UPDATE exercises SET name_es = 'Apertura a un brazo con mancuerna sobre fitball' WHERE external_id = '1288';
-- dumbbell one arm french press on exercise ball
UPDATE exercises SET name_es = 'Press francés a un brazo con mancuerna sobre fitball' WHERE external_id = '1736';
-- dumbbell one arm hammer press on exercise ball
UPDATE exercises SET name_es = 'Press martillo a un brazo con mancuerna sobre fitball' WHERE external_id = '1621';
-- dumbbell one arm lateral raise with support
UPDATE exercises SET name_es = 'Elevación lateral a un brazo con mancuerna y apoyo' WHERE external_id = '0356';
-- dumbbell one arm press on exercise ball
UPDATE exercises SET name_es = 'Press a un brazo con mancuerna sobre fitball' WHERE external_id = '1290';
-- dumbbell one arm pullover on exercise ball
UPDATE exercises SET name_es = 'Pullover a un brazo con mancuerna sobre fitball' WHERE external_id = '1291';
-- dumbbell one arm reverse fly (with support)
UPDATE exercises SET name_es = 'Apertura inversa a un brazo con mancuerna y apoyo' WHERE external_id = '0359';
-- dumbbell one arm seated bicep curl on exercise ball
UPDATE exercises SET name_es = 'Curl de bíceps sentado a un brazo con mancuerna sobre fitball' WHERE external_id = '1668';
-- dumbbell one arm triceps extension (on bench)
UPDATE exercises SET name_es = 'Extensión de tríceps a un brazo con mancuerna en banco' WHERE external_id = '0362';
-- dumbbell one leg fly on exercise ball
UPDATE exercises SET name_es = 'Apertura con mancuernas a una pierna sobre fitball' WHERE external_id = '1292';
-- dumbbell over bench neutral wrist curl
UPDATE exercises SET name_es = 'Curl de muñeca neutro con mancuernas sobre banco' WHERE external_id = '0365';
-- dumbbell over bench one arm neutral wrist curl
UPDATE exercises SET name_es = 'Curl de muñeca neutro a un brazo con mancuerna sobre banco' WHERE external_id = '0366';
-- dumbbell over bench one arm reverse wrist curl
UPDATE exercises SET name_es = 'Curl de muñeca inverso a un brazo con mancuerna sobre banco' WHERE external_id = '1441';
-- dumbbell over bench one arm wrist curl
UPDATE exercises SET name_es = 'Curl de muñeca a un brazo con mancuerna sobre banco' WHERE external_id = '0367';
-- dumbbell over bench revers wrist curl
UPDATE exercises SET name_es = 'Curl de muñeca inverso con mancuernas sobre banco' WHERE external_id = '0368';
-- dumbbell over bench wrist curl
UPDATE exercises SET name_es = 'Curl de muñeca con mancuernas sobre banco' WHERE external_id = '0369';
-- dumbbell preacher curl over exercise ball
UPDATE exercises SET name_es = 'Curl predicador con mancuernas sobre fitball' WHERE external_id = '1673';
-- dumbbell press on exercise ball
UPDATE exercises SET name_es = 'Press con mancuernas sobre fitball' WHERE external_id = '1293';
-- dumbbell pullover hip extension on exercise ball
UPDATE exercises SET name_es = 'Pullover con extensión de cadera con mancuerna sobre fitball' WHERE external_id = '1294';
-- dumbbell pullover on exercise ball
UPDATE exercises SET name_es = 'Pullover con mancuerna sobre fitball' WHERE external_id = '1295';
-- dumbbell seated alternate hammer curl on exercise ball
UPDATE exercises SET name_es = 'Curl martillo alterno sentado con mancuernas sobre fitball' WHERE external_id = '1676';
-- dumbbell seated biceps curl (on stability ball)
UPDATE exercises SET name_es = 'Curl de bíceps sentado con mancuernas sobre fitball' WHERE external_id = '0390';
-- dumbbell seated biceps curl to shoulder press
UPDATE exercises SET name_es = 'Curl de bíceps sentado a press de hombro con mancuernas' WHERE external_id = '3547';
-- dumbbell seated one arm bicep curl on exercise ball with leg raised
UPDATE exercises SET name_es = 'Curl de bíceps sentado a un brazo con mancuerna sobre fitball y pierna elevada' WHERE external_id = '1679';
-- dumbbell side plank with rear fly
UPDATE exercises SET name_es = 'Plancha lateral con apertura posterior con mancuerna' WHERE external_id = '3664';
-- dumbbell single leg deadlift with stepbox support
UPDATE exercises SET name_es = 'Peso muerto a una pierna con mancuernas y apoyo en step' WHERE external_id = '2805';
-- dumbbell standing alternate hammer curl and press
UPDATE exercises SET name_es = 'Curl martillo alterno y press de pie con mancuernas' WHERE external_id = '3560';
-- dumbbell standing one arm curl (over incline bench)
UPDATE exercises SET name_es = 'Curl a un brazo de pie con mancuerna sobre banco inclinado' WHERE external_id = '0422';
-- dumbbell standing one arm curl over incline bench
UPDATE exercises SET name_es = 'Curl a un brazo de pie con mancuerna sobre banco inclinado' WHERE external_id = '1680';
-- dumbbell sumo pull through
UPDATE exercises SET name_es = 'Pull through sumo con mancuerna' WHERE external_id = '2808';
-- dumbbell tricep kickback with stork stance
UPDATE exercises SET name_es = 'Patada de tríceps con mancuerna en apoyo a una pierna' WHERE external_id = '1742';
-- exercise ball back extension with arms extended
UPDATE exercises SET name_es = 'Extensión de espalda en fitball con los brazos extendidos' WHERE external_id = '1333';
-- exercise ball back extension with rotation
UPDATE exercises SET name_es = 'Extensión de espalda en fitball con rotación' WHERE external_id = '1336';
-- exercise ball on the wall calf raise
UPDATE exercises SET name_es = 'Elevación de talones con fitball contra la pared' WHERE external_id = '1382';
-- exercise ball on the wall calf raise (tennis ball between ankles)
UPDATE exercises SET name_es = 'Elevación de talones con fitball contra la pared y pelota entre los tobillos' WHERE external_id = '3241';
-- exercise ball on the wall calf raise (tennis ball between knees)
UPDATE exercises SET name_es = 'Elevación de talones con fitball contra la pared y pelota entre las rodillas' WHERE external_id = '3240';
-- ez bar french press on exercise ball
UPDATE exercises SET name_es = 'Press francés con barra Z sobre fitball' WHERE external_id = '1747';
-- ez-bar biceps curl (with arm blaster)
UPDATE exercises SET name_es = 'Curl de bíceps con barra Z y arm blaster' WHERE external_id = '2404';
-- floor fly (with barbell)
UPDATE exercises SET name_es = 'Apertura en el suelo con barra' WHERE external_id = '0458';
-- front plank with twist
UPDATE exercises SET name_es = 'Plancha frontal con giro' WHERE external_id = '0464';
-- glute bridge two legs on bench (male)
UPDATE exercises SET name_es = 'Puente de glúteos con ambas piernas en banco' WHERE external_id = '3523';
-- hug keens to chest
UPDATE exercises SET name_es = 'Abrazo de rodillas al pecho' WHERE external_id = '1418';
-- hyperextension (on bench)
UPDATE exercises SET name_es = 'Hiperextensión en banco' WHERE external_id = '0488';
-- incline push-up (on box)
UPDATE exercises SET name_es = 'Flexión inclinada con apoyo en cajón' WHERE external_id = '3785';
-- intermediate hip flexor and quad stretch
UPDATE exercises SET name_es = 'Estiramiento intermedio de flexor de cadera y cuádriceps' WHERE external_id = '1564';
-- inverse leg curl (on pull-up cable machine)
UPDATE exercises SET name_es = 'Curl femoral inverso en máquina de dominadas' WHERE external_id = '2400';
-- inverted row on bench
UPDATE exercises SET name_es = 'Remo invertido en banco' WHERE external_id = '2298';
-- inverted row with straps
UPDATE exercises SET name_es = 'Remo invertido con correas' WHERE external_id = '0498';
-- kettlebell alternating press on floor
UPDATE exercises SET name_es = 'Press alterno con pesa rusa en el suelo' WHERE external_id = '0519';
-- kettlebell extended range one arm press on floor
UPDATE exercises SET name_es = 'Press a un brazo con pesa rusa en el suelo y recorrido ampliado' WHERE external_id = '0531';
-- kettlebell lunge pass through
UPDATE exercises SET name_es = 'Zancada con pase de pesa rusa entre las piernas' WHERE external_id = '0536';
-- kettlebell one arm clean and jerk
UPDATE exercises SET name_es = 'Cargada y envión a un brazo con pesa rusa' WHERE external_id = '0537';
-- kettlebell one arm military press to the side
UPDATE exercises SET name_es = 'Press militar lateral a un brazo con pesa rusa' WHERE external_id = '0539';
-- l-sit on floor
UPDATE exercises SET name_es = 'L-sit en el suelo' WHERE external_id = '3419';
-- lever bent-over row with v-bar
UPDATE exercises SET name_es = 'Remo inclinado en máquina con barra V' WHERE external_id = '3200';
-- lever seated squat calf raise on leg press machine
UPDATE exercises SET name_es = 'Elevación de talones sentado en prensa de piernas' WHERE external_id = '1385';
-- low glute bridge on floor
UPDATE exercises SET name_es = 'Puente de glúteos bajo en el suelo' WHERE external_id = '3013';
-- lunge with jump
UPDATE exercises SET name_es = 'Zancada con salto' WHERE external_id = '3582';
-- lunge with twist
UPDATE exercises SET name_es = 'Zancada con giro' WHERE external_id = '1688';
-- lying elbow to knee
UPDATE exercises SET name_es = 'Codo a rodilla tumbado' WHERE external_id = '2312';
-- medicine ball catch and overhead throw
UPDATE exercises SET name_es = 'Recepción y lanzamiento por encima de la cabeza con balón medicinal' WHERE external_id = '1353';
-- medicine ball chest push with run release
UPDATE exercises SET name_es = 'Empuje de pecho con balón medicinal y salida en carrera' WHERE external_id = '1312';
-- narrow push-up on exercise ball
UPDATE exercises SET name_es = 'Flexión cerrada sobre fitball' WHERE external_id = '2328';
-- one arm slam (with medicine ball)
UPDATE exercises SET name_es = 'Lanzamiento al suelo a un brazo con balón medicinal' WHERE external_id = '0640';
-- pike-to-cobra push-up
UPDATE exercises SET name_es = 'Flexión de pica a cobra' WHERE external_id = '3662';
-- posterior step to overhead reach
UPDATE exercises SET name_es = 'Paso atrás con estiramiento por encima de la cabeza' WHERE external_id = '1687';
-- potty squat with support
UPDATE exercises SET name_es = 'Sentadilla profunda con apoyo' WHERE external_id = '3132';
-- prone twist on stability ball
UPDATE exercises SET name_es = 'Giro en posición prona sobre fitball' WHERE external_id = '1707';
-- push and pull bodyweight
UPDATE exercises SET name_es = 'Empuje y tracción con peso corporal' WHERE external_id = '1689';
-- push to run
UPDATE exercises SET name_es = 'Empuje con salida en carrera' WHERE external_id = '3638';
-- push-up (on stability ball)
UPDATE exercises SET name_es = 'Flexión sobre fitball' WHERE external_id = '0655';
-- push-up (on stability ball)
UPDATE exercises SET name_es = 'Flexión sobre fitball' WHERE external_id = '0656';
-- push-up on lower arms
UPDATE exercises SET name_es = 'Flexión sobre antebrazos' WHERE external_id = '1467';
-- push-up to side plank
UPDATE exercises SET name_es = 'Flexión a plancha lateral' WHERE external_id = '0664';
-- resistance band hip thrusts on knees (female)
UPDATE exercises SET name_es = 'Hip thrust de rodillas con banda de resistencia' WHERE external_id = '3236';
-- reverse hyper extension (on stability ball)
UPDATE exercises SET name_es = 'Hiperextensión inversa sobre fitball' WHERE external_id = '0675';
-- reverse hyper on flat bench
UPDATE exercises SET name_es = 'Hiperextensión inversa en banco plano' WHERE external_id = '1423';
-- reverse plank with leg lift
UPDATE exercises SET name_es = 'Plancha inversa con elevación de pierna' WHERE external_id = '3663';
-- self assisted inverse leg curl (on floor)
UPDATE exercises SET name_es = 'Curl femoral inverso autoasistido en el suelo' WHERE external_id = '0696';
-- side hip (on parallel bars)
UPDATE exercises SET name_es = 'Elevación lateral de cadera en paralelas' WHERE external_id = '0709';
-- single leg bridge with outstretched leg
UPDATE exercises SET name_es = 'Puente a una pierna con la otra extendida' WHERE external_id = '3645';
-- sit-up with arms on chest
UPDATE exercises SET name_es = 'Abdominal con los brazos sobre el pecho' WHERE external_id = '3679';
-- sled calf press on leg press
UPDATE exercises SET name_es = 'Press de pantorrilla en prensa de piernas' WHERE external_id = '1391';
-- sled one leg calf press on leg press
UPDATE exercises SET name_es = 'Press de pantorrilla a una pierna en prensa de piernas' WHERE external_id = '1392';
-- smith behind neck press
UPDATE exercises SET name_es = 'Press tras nuca en multipower' WHERE external_id = '0747';
-- squat on bosu ball
UPDATE exercises SET name_es = 'Sentadilla sobre bosu' WHERE external_id = '1705';
-- squat to overhead reach
UPDATE exercises SET name_es = 'Sentadilla con estiramiento por encima de la cabeza' WHERE external_id = '1685';
-- squat to overhead reach with twist
UPDATE exercises SET name_es = 'Sentadilla con estiramiento por encima de la cabeza y giro' WHERE external_id = '1686';
-- standing behind neck press
UPDATE exercises SET name_es = 'Press tras nuca de pie' WHERE external_id = '0788';
-- standing hamstring and calf stretch with strap
UPDATE exercises SET name_es = 'Estiramiento de isquios y pantorrilla de pie con correa' WHERE external_id = '1599';
-- triceps dip (between benches)
UPDATE exercises SET name_es = 'Fondo de tríceps entre bancos' WHERE external_id = '0813';
-- v-sit on floor
UPDATE exercises SET name_es = 'V-sit en el suelo' WHERE external_id = '3420';
-- vertical leg raise (on parallel bars)
UPDATE exercises SET name_es = 'Elevación vertical de piernas en paralelas' WHERE external_id = '0826';
-- walking on incline treadmill
UPDATE exercises SET name_es = 'Caminar en cinta inclinada' WHERE external_id = '3666';
-- walking on stepmill
UPDATE exercises SET name_es = 'Caminar en escaladora' WHERE external_id = '2311';
-- weighted close grip chin-up on dip cage
UPDATE exercises SET name_es = 'Dominada supina con agarre cerrado y lastre en jaula de fondos' WHERE external_id = '2987';
-- weighted hyperextension (on stability ball)
UPDATE exercises SET name_es = 'Hiperextensión con lastre sobre fitball' WHERE external_id = '0835';
-- weighted lunge with swing
UPDATE exercises SET name_es = 'Zancada con lastre y balanceo' WHERE external_id = '3644';
-- weighted overhead crunch (on stability ball)
UPDATE exercises SET name_es = 'Crunch con lastre por encima de la cabeza sobre fitball' WHERE external_id = '0840';
-- weighted seated bicep curl (on stability ball)
UPDATE exercises SET name_es = 'Curl de bíceps sentado con lastre sobre fitball' WHERE external_id = '0847';
-- weighted seated twist (on stability ball)
UPDATE exercises SET name_es = 'Giro sentado con lastre sobre fitball' WHERE external_id = '0849';
-- weighted side bend (on stability ball)
UPDATE exercises SET name_es = 'Flexión lateral con lastre sobre fitball' WHERE external_id = '0850';
-- weighted triceps dip on high parallel bars
UPDATE exercises SET name_es = 'Fondo de tríceps con lastre en paralelas altas' WHERE external_id = '1767';
-- wide-grip chest dip on high parallel bars
UPDATE exercises SET name_es = 'Fondo de pecho con agarre ancho en paralelas altas' WHERE external_id = '2363';
