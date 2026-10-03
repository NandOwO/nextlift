-- Nombres de ejercicio que salen en las capturas del informe.
--
-- La V8 arreglo los 186 nombres que quedaban cortados a media frase. Queda
-- otra clase de dano del mismo traductor automatico: unos 460 nombres donde
-- la palabra que no supo resolver acabo entre parentesis y en ingles
-- ("Fondos (ring)", "Remo con barra (pendlay)"), ademas de concordancias
-- rotas ("Sentadilla apoyado") y terminos que no son los que se usan en un
-- gimnasio ("Elevacion de pantorrilla" por "de talones").
--
-- Esta migracion no los arregla todos: corrige los que aparecen en la rutina
-- que se usa para las capturas del informe, donde un "Fondos (ring)" se lee
-- en grande. El resto sigue pendiente de decidir si se retraduce el catalogo
-- entero, que son unas 460 filas mas y pide una tabla de vocabulario en vez
-- de ir nombre a nombre.
--
-- Como en la V8, se referencia por external_id y no por el id de la fila.

-- barbell pendlay row
UPDATE exercises SET name_es = 'Remo Pendlay con barra' WHERE external_id = '3017';
-- barbell standing calf raise
UPDATE exercises SET name_es = 'Elevación de talones de pie con barra' WHERE external_id = '1372';
-- bench dip (knees bent)
UPDATE exercises SET name_es = 'Fondo de tríceps en banco con rodillas flexionadas' WHERE external_id = '0129';
-- cambered bar lying row
UPDATE exercises SET name_es = 'Remo tumbado con barra cambered' WHERE external_id = '0248';
-- dumbbell decline hammer press
UPDATE exercises SET name_es = 'Press martillo declinado con mancuernas' WHERE external_id = '0303';
-- dumbbell hammer curl
UPDATE exercises SET name_es = 'Curl martillo con mancuernas' WHERE external_id = '0313';
-- dumbbell incline hammer press
UPDATE exercises SET name_es = 'Press martillo inclinado con mancuernas' WHERE external_id = '0321';
-- dumbbell lying femoral
UPDATE exercises SET name_es = 'Curl femoral tumbado con mancuernas' WHERE external_id = '0339';
-- dumbbell supported squat
UPDATE exercises SET name_es = 'Sentadilla con apoyo y mancuernas' WHERE external_id = '2803';
-- elbow dips
UPDATE exercises SET name_es = 'Fondos en codos' WHERE external_id = '3287';
-- lever shoulder press
UPDATE exercises SET name_es = 'Press de hombro en máquina' WHERE external_id = '0603';
-- mixed grip chin-up
UPDATE exercises SET name_es = 'Dominada con agarre mixto' WHERE external_id = '0627';
-- ring dips
UPDATE exercises SET name_es = 'Fondos en anillas' WHERE external_id = '0677';
-- three bench dip
UPDATE exercises SET name_es = 'Fondo de tríceps entre tres bancos' WHERE external_id = '1753';
