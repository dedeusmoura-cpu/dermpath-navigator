import type { AlgorithmNode } from "../types/algorithm";

// Algoritmo no formato do livro. Reaproveita a árvore do site inteira e troca
// apenas o ramo espongiótico (ver `replacesNodeId` e getChildMap em utils/tree).
// Fonte: capítulo 13, "Dermatites espongióticas".

export const BOOK_SPONGIOTIC_ROOT_ID = "livro-espongiotica";
export const SITE_SPONGIOTIC_ROOT_ID = "perivascular-espongiotica";

export const bookTranslationsEn: Record<string, string> = {};

type Text = [pt: string, en: string];

function pt([text, english]: Text): string {
  bookTranslationsEn[text] = english;
  return text;
}

interface Branch {
  id: string;
  // Achado que leva a este nó (rótulo no mapa). Sem ele, usa-se o título.
  finding?: Text;
  title: Text;
  description: Text;
  children?: Branch[];
  type?: "diagnosis" | "morphologic_terminal";
  possibilities?: Text[];
  // Nó do site cuja nota "Tome nota" serve para este diagnóstico.
  noteNodeId?: string;
  synonyms?: string[];
}

const bookNodes: AlgorithmNode[] = [];

function addBranch(branch: Branch, parentId: string): string {
  const id = branch.id === BOOK_SPONGIOTIC_ROOT_ID ? branch.id : `livro-${branch.id}`;
  const title = pt(branch.title);
  const description = pt(branch.description);
  const base = { id, title, description, parentId, edition: "livro" as const, synonyms: branch.synonyms };

  if (!branch.children) {
    bookNodes.push({
      ...base,
      type: branch.type ?? "diagnosis",
      noteNodeId: branch.noteNodeId,
      result: { title, summary: description, possibilities: branch.possibilities?.map(pt) },
    });
    return id;
  }

  const node: AlgorithmNode = { ...base, type: "decision", options: [] };
  bookNodes.push(node);
  node.options = branch.children.map((child) => ({
    label: pt(child.finding ?? child.title),
    nextNodeId: addBranch(child, id),
  }));
  return id;
}

const CONTACT: Text = ["Dermatite de contato", "Contact dermatitis"];
const NUMMULAR: Text = ["Dermatite numular", "Nummular dermatitis"];
const DERMATOPHYTOSIS: Text = ["Dermatofitose", "Dermatophytosis"];
const ARTHROPOD: Text = ["Insulto por artrópode", "Arthropod assault"];
const GROVER: Text = ["Doença de Grover", "Grover disease"];
const PEMPHIGUS_FOLIACEUS: Text = ["Pênfigo foliáceo", "Pemphigus foliaceus"];

const intense: Branch = {
  id: "esp-intensa",
  title: ["Espongiose intensa com vesículas intraepidérmicas", "Marked spongiosis with intraepidermal vesicles"],
  description: [
    "Padrão dos eczemas em fase aguda. A histopatologia não distingue os eczemas entre si: o laudo é descritivo e a distinção depende da clínica.",
    "Pattern of acute eczemas. Histopathology does not separate them from one another: the report is descriptive and the distinction is clinical.",
  ],
  children: [
    {
      id: "esp-intensa-sem-pista",
      title: ["Sem pista adicional", "No additional clue"],
      description: ["Selecione o diagnóstico conforme a clínica.", "Select the diagnosis according to the clinical picture."],
      children: [
        {
          id: "dx-intensa-contato",
          title: CONTACT,
          description: [
            "Espongiose intensa com infiltrado linfocitário perivascular, por vezes com eosinófilos, compatível com dermatite de contato. A ausência de eosinófilos não afasta o diagnóstico.",
            "Marked spongiosis with a perivascular lymphocytic infiltrate, sometimes with eosinophils, compatible with contact dermatitis. Absence of eosinophils does not exclude it.",
          ],
        },
        {
          id: "dx-intensa-numular",
          title: NUMMULAR,
          description: [
            "Espongiose intensa com infiltrado linfocitário perivascular, compatível com dermatite numular. A distinção da dermatite de contato é clínica.",
            "Marked spongiosis with a perivascular lymphocytic infiltrate, compatible with nummular dermatitis. The distinction from contact dermatitis is clinical.",
          ],
        },
      ],
    },
    {
      id: "esp-intensa-volar",
      title: ["Pele volar", "Volar skin"],
      description: [
        "Em pele volar, considerar também a dermatite disidrótica e a reação id, além da dermatite de contato e da numular.",
        "On volar skin, also consider dyshidrotic dermatitis and id reaction, in addition to contact and nummular dermatitis.",
      ],
      children: [
        {
          id: "dx-intensa-disidrotica",
          title: ["Dermatite disidrótica", "Dyshidrotic dermatitis"],
          description: [
            "Espongiose intensa com vesículas em pele volar, compatível com dermatite disidrótica.",
            "Marked spongiosis with vesicles on volar skin, compatible with dyshidrotic dermatitis.",
          ],
        },
        {
          id: "dx-intensa-reacao-id",
          title: ["Reação id", "Id reaction"],
          description: [
            "Espongiose intensa com vesículas em pele volar, compatível com reação id.",
            "Marked spongiosis with vesicles on volar skin, compatible with id reaction.",
          ],
        },
      ],
    },
    {
      id: "dx-intensa-fotoalergica",
      finding: ["Áreas fotoexpostas", "Sun-exposed areas"],
      title: ["Dermatite fotoalérgica", "Photoallergic dermatitis"],
      description: [
        "Indistinguível da dermatite de contato alérgica à histopatologia. O acometimento do plexo profundo é pista inconstante; o diagnóstico depende da clínica e do fototeste de contato.",
        "Histopathologically indistinguishable from allergic contact dermatitis. Deep plexus involvement is an inconstant clue; diagnosis relies on the clinical picture and photopatch testing.",
      ],
      noteNodeId: "dx-vesico-dermatite-fotoalergica-precoce",
    },
    {
      id: "dx-intensa-dermatofitose",
      finding: ["Com hifas", "With hyphae"],
      title: DERMATOPHYTOSIS,
      description: [
        "Espongiose intensa com vesículas e hifas na camada córnea ao PAS ou Grocott. Pode simular um eczema agudo; por isso, procure sempre hifas.",
        "Marked spongiosis with vesicles and hyphae in the cornified layer on PAS or Grocott stain. It may mimic acute eczema, so always look for hyphae.",
      ],
      noteNodeId: "dx-vesico-espongiose-dermatofitose",
    },
  ],
};

const psoriasiform: Branch = {
  id: "esp-psoriasiforme",
  title: ["Espongiose com hiperplasia psoriasiforme", "Spongiosis with psoriasiform hyperplasia"],
  description: [
    "Compare os cones epidérmicos, os platôs suprapapilares, a camada granulosa e a escama, e considere a topografia.",
    "Compare the rete ridges, suprapapillary plates, granular layer and scale, and consider the site.",
  ],
  children: [
    {
      id: "dx-psor-eczemas",
      finding: [
        "Cones largos, platôs espessos, granulosa preservada, escama-crosta",
        "Broad rete ridges, thick plates, preserved granular layer, scale-crust",
      ],
      title: ["Eczemas subagudos e crônicos", "Subacute and chronic eczemas"],
      description: [
        "Espongiose significativa, escama-crosta e eosinófilos favorecem eczema. Eosinófilos em pequeno número não excluem psoríase.",
        "Significant spongiosis, scale-crust and eosinophils favor eczema. Small numbers of eosinophils do not exclude psoriasis.",
      ],
      synonyms: ["dermatite de contato", "dermatite numular"],
    },
    {
      id: "dx-psor-acral",
      finding: ["Pele acral, com achados de psoríase", "Acral skin, with psoriasis findings"],
      title: ["Psoríase acral (palmoplantar)", "Acral (palmoplantar) psoriasis"],
      description: [
        "A espongiose pode estar presente mesmo em lesões plenamente estabelecidas, com grande sobreposição com as dermatites espongióticas. A correlação clínica é essencial.",
        "Spongiosis may be present even in fully established lesions, with considerable overlap with spongiotic dermatitides. Clinical correlation is essential.",
      ],
      synonyms: ["psoríase palmoplantar", "psoriase acral"],
    },
    {
      id: "dx-psor-invertida",
      finding: ["Pele de dobras, com achados de psoríase", "Intertriginous skin, with psoriasis findings"],
      title: ["Psoríase invertida", "Inverse psoriasis"],
      description: [
        "A espongiose pode estar presente em lesões plenamente estabelecidas, e os eosinófilos são encontrados na maioria das biópsias. A correlação clínica é essencial.",
        "Spongiosis may be present in fully established lesions, and eosinophils are found in most biopsies. Clinical correlation is essential.",
      ],
      synonyms: ["psoriase invertida", "psoríase de dobras"],
    },
    {
      id: "dx-psor-estase",
      finding: [
        "Pernas: vasos de paredes espessadas, hemácias extravasadas e siderófagos",
        "Legs: thick-walled vessels, extravasated erythrocytes and siderophages",
      ],
      title: ["Dermatite de estase", "Stasis dermatitis"],
      description: [
        "Alterações de eczema somadas a proliferação de vasos de paredes espessadas, hemácias extravasadas e siderófagos. O surgimento de vesículas deve levantar a suspeita de contato a tópicos.",
        "Eczematous changes plus increased thick-walled vessels, extravasated erythrocytes and siderophages. Vesicles should raise suspicion of contact dermatitis to topical agents.",
      ],
    },
  ],
};

const parakeratosis: Branch = {
  id: "esp-casquetes",
  title: ["Espongiose leve com casquetes de paraqueratose", "Mild spongiosis with mounds of parakeratosis"],
  description: ["Procure neutrófilos nos casquetes de paraqueratose.", "Look for neutrophils in the mounds of parakeratosis."],
  children: [
    {
      id: "esp-casquetes-sem-neutrofilos",
      title: ["Sem neutrófilos", "Without neutrophils"],
      description: [
        "A camada granulosa está relativamente preservada. Os achados são superponíveis, e a clínica decide.",
        "The granular layer is relatively preserved. Findings overlap, and the clinical picture decides.",
      ],
      children: [
        {
          id: "dx-casq-pitiriase-rosea",
          title: ["Pitiríase rósea", "Pityriasis rosea"],
          description: [
            "Espongiose leve e casquetes de paraqueratose sem neutrófilos. Hemácias extravasadas são frequentes, mas não exclusivas.",
            "Mild spongiosis and mounds of parakeratosis without neutrophils. Extravasated erythrocytes are frequent but not exclusive.",
          ],
        },
        {
          id: "dx-casq-eac",
          title: ["Eritema anular centrífugo", "Erythema annulare centrifugum"],
          description: [
            "Espongiose leve e casquetes de paraqueratose sem neutrófilos. Favorecer quando todas as hipóteses clínicas forem de lesões anulares.",
            "Mild spongiosis and mounds of parakeratosis without neutrophils. Favor it when all clinical hypotheses are annular dermatoses.",
          ],
        },
      ],
    },
    {
      id: "esp-casquetes-com-neutrofilos",
      title: ["Com neutrófilos", "With neutrophils"],
      description: ["Faça sempre PAS ou Grocott.", "Always perform PAS or Grocott stain."],
      children: [
        {
          id: "dx-casq-psoriase-gutata",
          finding: ["Sem hifas, granulosa diminuída", "No hyphae, diminished granular layer"],
          title: ["Psoríase eruptiva/gutata", "Eruptive/guttate psoriasis"],
          description: [
            "Casquetes de paraqueratose com neutrófilos, sem hifas. A hiperplasia psoriasiforme pode estar ausente nas lesões iniciais.",
            "Mounds of parakeratosis with neutrophils, without hyphae. Psoriasiform hyperplasia may be absent in early lesions.",
          ],
        },
        {
          id: "dx-casq-dermatofitose",
          finding: ["Com hifas", "With hyphae"],
          title: DERMATOPHYTOSIS,
          description: [
            "Hifas na camada córnea ao PAS ou Grocott. O sinal do sanduíche é uma pista, mas não é específico.",
            "Hyphae in the cornified layer on PAS or Grocott stain. The sandwich sign is a clue but is not specific.",
          ],
        },
      ],
    },
  ],
};

const eosinophilic: Branch = {
  id: "esp-eosinofilica",
  title: ["Espongiose eosinofílica", "Eosinophilic spongiosis"],
  description: [
    "Considere sempre a possibilidade de doença imunobolhosa, mesmo sem bolhas clinicamente evidentes.",
    "Always consider immunobullous disease, even without clinically evident blisters.",
  ],
  children: [
    {
      id: "esp-eos-sem-pista",
      title: ["Sem pista adicional", "No additional clue"],
      description: [
        "A espongiose eosinofílica não permite diagnóstico específico de dermatite de contato alérgica.",
        "Eosinophilic spongiosis does not allow a specific diagnosis of allergic contact dermatitis.",
      ],
      children: [
        {
          id: "dx-eos-eczemas",
          title: ["Eczemas", "Eczemas"],
          description: ["A distinção entre os eczemas depende da clínica.", "The distinction between eczemas is clinical."],
          possibilities: [
            ["Dermatite de contato alérgica", "Allergic contact dermatitis"],
            ["Dermatite fotoalérgica", "Photoallergic dermatitis"],
            NUMMULAR,
            ["Dermatite atópica", "Atopic dermatitis"],
            ["Dermatite disidrótica", "Dyshidrotic dermatitis"],
            ["Reação id", "Id reaction"],
          ],
        },
        {
          id: "dx-eos-medicamento",
          title: ["Reação espongiótica a medicamento", "Spongiotic drug reaction"],
          description: [
            "Indistinguível dos demais eczemas à histopatologia; a suspeita depende da história de medicamentos.",
            "Histopathologically indistinguishable from other eczemas; suspicion relies on the drug history.",
          ],
          synonyms: ["farmacodermia"],
        },
      ],
    },
    {
      id: "esp-eos-juncao",
      title: [
        "Eosinófilos na junção dermoepidérmica e edema da derme papilar, sem vesículas",
        "Eosinophils at the dermoepidermal junction and papillary dermal edema, without vesicles",
      ],
      description: [
        "Fase urticariforme. Solicite imunofluorescência direta e repita, se negativa, quando a suspeita persistir.",
        "Urticarial phase. Request direct immunofluorescence and repeat it, if negative, when suspicion persists.",
      ],
      children: [
        {
          id: "dx-eos-penfigoide-bolhoso",
          title: ["Penfigoide bolhoso, fase urticariforme", "Bullous pemphigoid, urticarial phase"],
          description: [
            "Espongiose eosinofílica e infiltrado rico em eosinófilos na derme papilar. Imunofluorescência direta: depósitos lineares de IgG e C3 na junção.",
            "Eosinophilic spongiosis and an eosinophil-rich papillary dermal infiltrate. Direct immunofluorescence: linear IgG and C3 at the junction.",
          ],
          noteNodeId: "dx-subepi-penfigoide-bolhoso",
        },
        {
          id: "dx-eos-penfigoide-gestacional",
          title: ["Penfigoide gestacional", "Pemphigoid gestationis"],
          description: [
            "Achados idênticos aos do penfigoide bolhoso. Imunofluorescência direta: C3 linear na junção, com IgG em cerca de metade dos casos.",
            "Findings identical to bullous pemphigoid. Direct immunofluorescence: linear C3 at the junction, with IgG in about half of cases.",
          ],
          noteNodeId: "dx-subepi-herpes-gestacional",
          synonyms: ["herpes gestationis"],
        },
      ],
    },
    {
      id: "esp-eos-acantolise",
      title: ["Acantólise inicial ou abscessos de eosinófilos", "Early acantholysis or eosinophilic abscesses"],
      description: [
        "Imunofluorescência direta: IgG intercelular, em padrão de rede.",
        "Direct immunofluorescence: intercellular IgG in a net-like pattern.",
      ],
      children: [
        {
          id: "dx-eos-penfigo-vulgar",
          title: ["Pênfigo vulgar", "Pemphigus vulgaris"],
          description: [
            "Início da acantólise na metade inferior da epiderme, por vezes com esboço de clivagem suprabasal.",
            "Early acantholysis in the lower half of the epidermis, sometimes with incipient suprabasal clefting.",
          ],
          noteNodeId: "group-vesico-acantolitica-suprabasal-coesa",
        },
        {
          id: "dx-eos-penfigo-foliaceo",
          title: PEMPHIGUS_FOLIACEUS,
          description: [
            "A espongiose eosinofílica pode preceder a acantólise. Distingue-se do pênfigo vulgar pelo nível da clivagem.",
            "Eosinophilic spongiosis may precede acantholysis. It is distinguished from pemphigus vulgaris by the level of cleavage.",
          ],
          noteNodeId: "dx-penfigo-foliaceo",
        },
        {
          id: "dx-eos-penfigo-vegetante",
          title: ["Pênfigo vegetante", "Pemphigus vegetans"],
          description: [
            "Espongiose eosinofílica exuberante, com abscessos intraepidérmicos de eosinófilos.",
            "Florid eosinophilic spongiosis with intraepidermal eosinophilic abscesses.",
          ],
        },
      ],
    },
    {
      id: "esp-eos-disqueratose",
      title: ["Vesículas com eosinófilos e queratinócitos disqueratósicos", "Vesicles with eosinophils and dyskeratotic keratinocytes"],
      description: ["A clínica resolve a distinção.", "The clinical picture settles the distinction."],
      children: [
        {
          id: "dx-eos-incontinencia",
          title: ["Incontinência pigmentar", "Incontinentia pigmenti"],
          description: [
            "Fase vesiculosa, presente ao nascimento ou nas primeiras semanas de vida, quase exclusivamente no sexo feminino.",
            "Vesicular stage, present at birth or in the first weeks of life, almost exclusively in females.",
          ],
          synonyms: ["incontinentia pigmenti"],
        },
        {
          id: "dx-eos-grover",
          title: GROVER,
          description: [
            "Pode reunir espongiose eosinofílica, vesículas e queratinócitos disqueratósicos; a clínica a separa da incontinência pigmentar.",
            "May combine eosinophilic spongiosis, vesicles and dyskeratotic keratinocytes; the clinical picture separates it from incontinentia pigmenti.",
          ],
          noteNodeId: "dx-doenca-grover",
        },
      ],
    },
    {
      id: "esp-eos-cunha",
      title: ["Infiltrado superficial e profundo, em cunha", "Superficial and deep wedge-shaped infiltrate"],
      description: [
        "Procure um foco de espongiose eosinofílica sobre o ápice do infiltrado e parasitas na camada córnea.",
        "Look for a focus of eosinophilic spongiosis above the apex of the infiltrate and for parasites in the cornified layer.",
      ],
      children: [
        {
          id: "dx-eos-artropode",
          title: ARTHROPOD,
          description: [
            "Infiltrado em cunha de linfócitos com eosinófilos, neutrófilos ou ambos, com foco de espongiose sobre o ápice.",
            "Wedge-shaped infiltrate of lymphocytes with eosinophils, neutrophils or both, with a focus of spongiosis above the apex.",
          ],
          noteNodeId: "dx-vesico-insulto-artropode-simuladores",
        },
        {
          id: "dx-eos-escabiose",
          title: ["Escabiose", "Scabies"],
          description: [
            "O diagnóstico depende do encontro do ácaro, de partes dele, de ovos ou de excrementos na camada córnea. Pode exigir cortes seriados.",
            "Diagnosis requires the mite, its parts, eggs or feces in the cornified layer. Serial sections may be needed.",
          ],
        },
        {
          id: "dx-eos-larva-migrans",
          title: ["Larva migrans cutânea", "Cutaneous larva migrans"],
          description: [
            "Achados semelhantes aos do insulto por artrópode; correlacionar com a clínica.",
            "Findings similar to those of arthropod assault; correlate clinically.",
          ],
        },
        {
          id: "dx-eos-cercariana",
          title: ["Dermatite cercariana", "Cercarial dermatitis"],
          description: [
            "Achados semelhantes aos do insulto por artrópode; correlacionar com a exposição.",
            "Findings similar to those of arthropod assault; correlate with exposure.",
          ],
        },
      ],
    },
    {
      id: "esp-eos-edema",
      title: ["Numerosos eosinófilos e edema da derme papilar", "Numerous eosinophils and papillary dermal edema"],
      description: [
        "Afaste a fase urticariforme das dermatoses bolhosas autoimunes.",
        "Exclude the urticarial phase of autoimmune bullous dermatoses.",
      ],
      children: [
        {
          id: "dx-eos-urticaria-papular",
          title: ["Urticária papular", "Papular urticaria"],
          description: [
            "Espongiose eosinofílica com numerosos eosinófilos e edema da derme papilar.",
            "Eosinophilic spongiosis with numerous eosinophils and papillary dermal edema.",
          ],
        },
        {
          id: "dx-eos-hipersensibilidade",
          title: ["Reação de hipersensibilidade urticariforme", "Urticarial hypersensitivity reaction"],
          description: [
            "Inclui reações a medicamentos. A fase urticariforme das dermatoses bolhosas autoimunes deve ser afastada.",
            "Includes drug reactions. The urticarial phase of autoimmune bullous dermatoses must be excluded.",
          ],
        },
      ],
    },
    {
      id: "dx-eos-puppp",
      finding: [
        "Gestante: espongiose discreta, eosinófilos sobretudo na derme",
        "Pregnancy: slight spongiosis, eosinophils mainly in the dermis",
      ],
      title: ["Pápulas e placas urticariformes pruriginosas da gravidez", "Pruritic urticarial papules and plaques of pregnancy"],
      description: [
        "Eosinófilos menos numerosos e predominantes na derme. Espongiose eosinofílica e eosinófilos ao longo da junção são incomuns, o que ajuda a separar do penfigoide gestacional.",
        "Eosinophils are fewer and mainly dermal. Eosinophilic spongiosis and eosinophils along the junction are uncommon, which helps separate it from pemphigoid gestationis.",
      ],
      synonyms: ["PUPPP", "gestação"],
    },
    {
      id: "dx-eos-eritema-toxico",
      finding: [
        "Recém-nascido: coleções de eosinófilos centradas em folículos",
        "Newborn: collections of eosinophils centered on follicles",
      ],
      title: ["Eritema tóxico do recém-nascido", "Erythema toxicum neonatorum"],
      description: [
        "Foliculite supurativa com muitos eosinófilos e focos de espongiose discreta. Pode exigir cortes seriados.",
        "Suppurative folliculitis with many eosinophils and foci of slight spongiosis. Serial sections may be needed.",
      ],
    },
  ],
};

const neutrophilic: Branch = {
  id: "esp-neutrofilica",
  title: ["Espongiose neutrofílica", "Neutrophilic spongiosis"],
  description: [
    "Procure fungos e bactérias e considere imunofluorescência direta.",
    "Look for fungi and bacteria and consider direct immunofluorescence.",
  ],
  children: [
    {
      id: "esp-neu-infeccao",
      title: ["Neutrófilos na camada córnea e na epiderme", "Neutrophils in the cornified layer and epidermis"],
      description: ["Faça PAS e, se necessário, Gram.", "Perform PAS and, if needed, Gram stain."],
      children: [
        {
          id: "dx-neu-dermatofitose",
          title: DERMATOPHYTOSIS,
          description: ["Hifas septadas na camada córnea ao PAS.", "Septate hyphae in the cornified layer on PAS."],
          noteNodeId: "dx-vesico-espongiose-neutrofilos-dermatofitose",
        },
        {
          id: "dx-neu-candidiase",
          title: ["Candidíase", "Candidiasis"],
          description: ["Pesquisar o fungo na camada córnea ao PAS.", "Search for the fungus in the cornified layer on PAS."],
        },
        {
          id: "dx-neu-impetigo",
          title: ["Impetigo", "Impetigo"],
          description: ["Pesquisar bactérias pela coloração de Gram.", "Search for bacteria with Gram stain."],
        },
        {
          id: "dx-neu-eczema-impetiginizado",
          title: ["Eczema escoriado ou impetiginizado", "Excoriated or impetiginized eczema"],
          description: [
            "Os eczemas habitualmente não têm neutrófilos na epiderme, exceto quando escoriados ou impetiginizados.",
            "Eczemas usually lack epidermal neutrophils, except when excoriated or impetiginized.",
          ],
        },
      ],
    },
    {
      id: "dx-neu-psoriase",
      finding: ["Pústula espongiforme", "Spongiform pustule"],
      title: ["Psoríase", "Psoriasis"],
      description: [
        "A psoríase é o protótipo da pústula espongiforme, mas o achado não é específico.",
        "Psoriasis is the prototype of the spongiform pustule, but the finding is not specific.",
      ],
    },
    {
      id: "esp-neu-papilar",
      title: [
        "Neutrófilos na derme papilar, com ou sem vesícula subepidérmica",
        "Neutrophils in the papillary dermis, with or without a subepidermal vesicle",
      ],
      description: ["Sem vesículas, a imunofluorescência direta é obrigatória.", "Without vesicles, direct immunofluorescence is mandatory."],
      children: [
        {
          id: "dx-neu-herpetiforme",
          title: ["Dermatite herpetiforme", "Dermatitis herpetiformis"],
          description: [
            "Espongiose neutrofílica na periferia das vesículas. Confirmar por imunofluorescência direta.",
            "Neutrophilic spongiosis at the periphery of vesicles. Confirm with direct immunofluorescence.",
          ],
          noteNodeId: "group-subepi-neutrofilos-bandas-sem-mucina",
        },
        {
          id: "dx-neu-iga-linear",
          title: ["Dermatose por IgA linear", "Linear IgA dermatosis"],
          description: [
            "Nas lesões urticariformes, espongiose neutrofílica com neutrófilos na derme papilar, sem vesículas.",
            "Urticarial lesions show neutrophilic spongiosis with papillary dermal neutrophils, without vesicles.",
          ],
          noteNodeId: "group-subepi-neutrofilos-bandas-sem-mucina",
        },
        {
          id: "dx-neu-lupus-bolhoso",
          title: ["Lúpus eritematoso bolhoso", "Bullous lupus erythematosus"],
          description: [
            "Predomínio de neutrófilos na derme papilar; pode haver fase urticariforme, sem vesículas.",
            "Predominantly neutrophils in the papillary dermis; an urticarial phase without vesicles may occur.",
          ],
          noteNodeId: "dx-lupus-eritematoso-sistemico-bolhoso",
        },
        {
          id: "dx-neu-eba",
          title: ["Epidermólise bolhosa adquirida", "Epidermolysis bullosa acquisita"],
          description: [
            "A espongiose pode ser neutrofílica ou eosinofílica.",
            "Spongiosis may be neutrophilic or eosinophilic.",
          ],
          noteNodeId: "dx-subepi-eba",
        },
      ],
    },
    {
      id: "esp-neu-subcornea",
      title: ["Clivagem ou pústula subcórnea", "Subcorneal cleavage or pustule"],
      description: ["Imunofluorescência direta e Gram orientam a distinção.", "Direct immunofluorescence and Gram stain guide the distinction."],
      children: [
        {
          id: "dx-neu-impetigo-bolhoso",
          title: ["Impetigo bolhoso", "Bullous impetigo"],
          description: [
            "Clivagem subcórnea com acantólise, neutrófilos e espongiose neutrofílica na periferia. Pesquisar bactérias ao Gram.",
            "Subcorneal cleavage with acantholysis, neutrophils and peripheral neutrophilic spongiosis. Search for bacteria with Gram stain.",
          ],
          noteNodeId: "dx-impetigo-bolhoso",
        },
        {
          id: "dx-neu-ssss",
          title: ["Síndrome da pele escaldada estafilocócica", "Staphylococcal scalded skin syndrome"],
          description: [
            "Clivagem subcórnea com acantólise semelhante à do pênfigo superficial.",
            "Subcorneal cleavage with acantholysis similar to superficial pemphigus.",
          ],
          noteNodeId: "dx-sindrome-pele-escaldada-estafilococica",
        },
        {
          id: "dx-neu-penfigo-foliaceo",
          title: PEMPHIGUS_FOLIACEUS,
          description: [
            "Clivagem superficial. Imunofluorescência direta: IgG intercelular, em padrão de rede.",
            "Superficial cleavage. Direct immunofluorescence: intercellular IgG in a net-like pattern.",
          ],
          noteNodeId: "dx-penfigo-foliaceo",
        },
        {
          id: "dx-neu-penfigo-iga",
          title: ["Pênfigo por IgA", "IgA pemphigus"],
          description: [
            "Imunofluorescência direta: depósitos intercelulares de IgA.",
            "Direct immunofluorescence: intercellular IgA deposits.",
          ],
          noteNodeId: "dx-penfigo-iga",
        },
      ],
    },
    {
      id: "dx-neu-prurigo-pigmentosa",
      finding: [
        "Queratinócitos balonizados ou necróticos, em lesão recente",
        "Ballooned or necrotic keratinocytes in an early lesion",
      ],
      title: ["Prurigo pigmentosa", "Prurigo pigmentosa"],
      description: [
        "Neutrófilos na derme papilar e em pequenas coleções na epiderme. A imunofluorescência direta negativa ajuda a afastar dermatite herpetiforme e dermatose por IgA linear.",
        "Neutrophils in the papillary dermis and in small epidermal collections. Negative direct immunofluorescence helps exclude dermatitis herpetiformis and linear IgA dermatosis.",
      ],
      synonyms: ["prurigo pigmentoso"],
    },
    {
      id: "dx-neu-herpes",
      finding: ["Alterações citopáticas virais", "Viral cytopathic changes"],
      title: ["Infecção herpética", "Herpetic infection"],
      description: [
        "Balonização e necrose dos queratinócitos podem acompanhar-se de espongiose neutrofílica; as alterações citopáticas indicam o diagnóstico.",
        "Ballooning and keratinocyte necrosis may be accompanied by neutrophilic spongiosis; cytopathic changes indicate the diagnosis.",
      ],
      noteNodeId: "dx-vesico-herpesvirus",
      synonyms: ["herpesvírus"],
    },
    {
      id: "esp-neu-secundaria",
      title: ["Espongiose secundária a processo dérmico", "Spongiosis secondary to a dermal process"],
      description: ["O processo principal está na derme.", "The main process is dermal."],
      children: [
        {
          id: "dx-neu-vasculite",
          title: ["Vasculite leucocitoclástica", "Leukocytoclastic vasculitis"],
          description: ["A espongiose neutrofílica é secundária à vasculite.", "Neutrophilic spongiosis is secondary to the vasculitis."],
        },
        {
          id: "dx-neu-sweet",
          title: ["Síndrome de Sweet", "Sweet syndrome"],
          description: [
            "O edema acentuado da derme papilar, somado à espongiose neutrofílica, pode simular dermatose vesicular subepidérmica.",
            "Marked papillary dermal edema plus neutrophilic spongiosis may mimic a subepidermal vesicular dermatosis.",
          ],
        },
      ],
    },
  ],
};

const lymphocytes: Branch = {
  id: "esp-linfocitos",
  title: ["Espongiose leve com linfócitos intraepidérmicos", "Mild spongiosis with intraepidermal lymphocytes"],
  description: [
    "Compare a quantidade de linfócitos na epiderme com a intensidade da espongiose.",
    "Compare the number of epidermal lymphocytes with the degree of spongiosis.",
  ],
  children: [
    {
      id: "dx-linf-micose-fungoide",
      finding: ["Muitos linfócitos, pouca espongiose", "Many lymphocytes, little spongiosis"],
      title: ["Micose fungoide, fase patch", "Mycosis fungoides, patch stage"],
      description: [
        "Também favorecem: linfócitos alinhados na camada basal, maiores que os da derme, e fibroplasia da derme papilar com colágeno em arame. A micose fungoide pode, por vezes, exibir espongiose proeminente, com coleções de Pautrier que simulam vesículas espongióticas.",
        "Also in favor: lymphocytes aligned along the basal layer, larger than the dermal ones, and papillary dermal fibroplasia with wiry collagen. Mycosis fungoides may at times show prominent spongiosis, with Pautrier collections simulating spongiotic vesicles.",
      ],
    },
    {
      id: "esp-linf-simuladores",
      title: ["Simuladores de micose fungoide", "Simulators of mycosis fungoides"],
      description: [
        "Edema da derme papilar, vesículas espongióticas e escamas-crostas favorecem uma dermatite espongiótica que simula a micose fungoide.",
        "Papillary dermal edema, spongiotic vesicles and scale-crusts favor a spongiotic dermatitis simulating mycosis fungoides.",
      ],
      children: [
        {
          id: "dx-linf-contato-linfomatoide",
          finding: [
            "Linfócitos poucos, pequenos e sem atipia; coleções de células de Langerhans",
            "Few, small lymphocytes without atypia; Langerhans cell collections",
          ],
          title: ["Dermatite de contato linfomatoide", "Lymphomatoid contact dermatitis"],
          description: [
            "Os linfócitos na epiderme são poucos, pequenos e sem atipia, e as coleções intraepidérmicas são de células de Langerhans, e não de Pautrier.",
            "Epidermal lymphocytes are few, small and without atypia, and the intraepidermal collections are of Langerhans cells rather than Pautrier collections.",
          ],
        },
        {
          id: "dx-linf-atopica-pseudolinfomatosa",
          finding: [
            "Sem desproporção entre os linfócitos na epiderme e a espongiose",
            "No disproportion between epidermal lymphocytes and spongiosis",
          ],
          title: ["Dermatite atópica pseudolinfomatosa", "Pseudolymphomatous atopic dermatitis"],
          description: [
            "Não há desproporção entre os linfócitos na epiderme e a espongiose, ao contrário do que ocorre na micose fungoide.",
            "There is no disproportion between epidermal lymphocytes and spongiosis, unlike in mycosis fungoides.",
          ],
        },
        {
          id: "dx-linf-actinica-cronica",
          finding: [
            "Líquen simples crônico sobreposto e predomínio de linfócitos T CD8+",
            "Superimposed lichen simplex chronicus and predominance of CD8+ T lymphocytes",
          ],
          title: ["Dermatite actínica crônica", "Chronic actinic dermatitis"],
          description: [
            "Alterações de líquen simples crônico sobrepostas e predomínio de linfócitos T CD8+ favorecem o processo reativo.",
            "Superimposed changes of lichen simplex chronicus and a predominance of CD8+ T lymphocytes favor a reactive process.",
          ],
          synonyms: ["reticuloide actínico"],
        },
      ],
    },
    {
      id: "dx-linf-insuficiente",
      finding: ["Achados insuficientes", "Insufficient findings"],
      title: ["Sugestivo, mas insuficiente para micose fungoide", "Suggestive but insufficient for mycosis fungoides"],
      type: "morphologic_terminal",
      description: [
        "Registrar que os achados são sugestivos, mas insuficientes, e recomendar acompanhamento clínico, com nova biópsia se surgirem ou progredirem lesões.",
        "State that the findings are suggestive but insufficient, and recommend clinical follow-up, with a new biopsy if lesions appear or progress.",
      ],
    },
  ],
};

const infundibular: Branch = {
  id: "esp-infundibular",
  title: ["Espongiose com acometimento infundibular", "Spongiosis with infundibular involvement"],
  description: ["Observe os óstios e os infundíbulos foliculares.", "Examine the follicular ostia and infundibula."],
  children: [
    {
      id: "dx-infund-seborreica",
      finding: ["Paraqueratose em ombro nos óstios foliculares", "Shoulder parakeratosis at follicular ostia"],
      title: ["Dermatite seborreica", "Seborrheic dermatitis"],
      description: [
        "Escama-crosta ou paraqueratose nos lábios dos óstios infundibulares é a pista constante. O padrão pode ser espongiótico, espongiótico e psoriasiforme ou psoriasiforme, conforme o estágio.",
        "Scale-crust or parakeratosis at the lips of infundibular ostia is the constant clue. The pattern may be spongiotic, spongiotic-psoriasiform or psoriasiform, depending on stage.",
      ],
    },
    {
      id: "dx-infund-fox-fordyce",
      finding: [
        "Infundíbulo dilatado com corneócitos e macrófagos espumosos",
        "Dilated infundibulum with corneocytes and foamy macrophages",
      ],
      title: ["Doença de Fox-Fordyce", "Fox-Fordyce disease"],
      description: [
        "Infundíbulos dilatados e preenchidos por corneócitos, em axilas, região genital ou perimamilar. A espongiose e a vesícula de retenção apócrina podem faltar.",
        "Dilated infundibula filled with corneocytes, in axillary, genital or periareolar skin. Spongiosis and the apocrine retention vesicle may be absent.",
      ],
    },
  ],
};

const acrosyringeal: Branch = {
  id: "esp-acrossiringio",
  title: ["Espongiose centrada nos acrossiríngios", "Spongiosis centered on acrosyringia"],
  description: ["Alteração nas porções intraepidérmicas dos ductos écrinos.", "Change in the intraepidermal portions of eccrine ducts."],
  children: [
    {
      id: "dx-acro-miliaria",
      finding: ["Infiltrado linfocitário perivascular superficial", "Superficial perivascular lymphocytic infiltrate"],
      title: ["Miliária rubra", "Miliaria rubra"],
      description: [
        "Espongiose centrada nos acrossiríngios. Na miliária cristalina, a vesícula é subcórnea.",
        "Spongiosis centered on acrosyringia. In miliaria crystallina, the vesicle is subcorneal.",
      ],
    },
  ],
};

addBranch(
  {
    id: BOOK_SPONGIOTIC_ROOT_ID,
    title: ["Espongiótica", "Spongiotic"],
    description: [
      "Qual é o padrão da espongiose? Procure sempre hifas na camada córnea e considere o tempo de evolução da lesão.",
      "What is the pattern of spongiosis? Always look for hyphae in the cornified layer and consider the age of the lesion.",
    ],
    children: [
      intense,
      psoriasiform,
      parakeratosis,
      {
        id: "esp-eos-neu",
        title: ["Espongiose eosinofílica e espongiose neutrofílica", "Eosinophilic and neutrophilic spongiosis"],
        description: [
          "Qual célula acompanha a espongiose na epiderme?",
          "Which cell accompanies the epidermal spongiosis?",
        ],
        children: [eosinophilic, neutrophilic],
      },
      lymphocytes,
      infundibular,
      acrosyringeal,
    ],
  },
  "perivascular",
);

bookNodes.find((node) => node.id === BOOK_SPONGIOTIC_ROOT_ID)!.replacesNodeId = SITE_SPONGIOTIC_ROOT_ID;

export const bookAlgorithmNodes = bookNodes;
