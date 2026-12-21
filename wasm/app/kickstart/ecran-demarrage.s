; =====================================================================
;  Écran de démarrage personnel : module résident pour la ROM Kickstart
; =====================================================================
; À assembler dans le bac à sable du 68k Trainer, puis « Exporter » :
; l'exécutable s'ajoute à sa ROM dans Atelier Kickstart → Ajouter un module.
;
; exec appelle Init au démarrage (RTF_COLDSTART), dans l'ordre des
; priorités : à -40, graphics.library est prête et l'écran « insérez une
; disquette » (strap, priorité -60) n'est pas encore affiché.
; Le code est dans la ROM : il ne s'écrit jamais lui-même. Sa mémoire de
; travail (image et liste Copper) est demandée à exec en Chip RAM.
;
; À personnaliser : TEXTES (en bas), COULEURS, DUREE.

LARGEUR  = 320
HAUTEUR  = 256
PLAN     = LARGEUR/8*HAUTEUR      ; 10240 octets par plan de bits
RP       = PLAN*2                 ; RastPort (100 octets)
BM       = RP+100                 ; BitMap (40 octets)
COP      = BM+40                  ; liste Copper
TAILLE   = COP+512
DUREE    = 200                    ; en images : 4 s en PAL

; ---- Étiquette RomTag : exec la trouve en parcourant la ROM ----------
RomTag:  dc.w $4AFC               ; RTC_MATCHWORD
         dc.l RomTag              ; rt_MatchTag : pointe sur elle-même
         dc.l Fin                 ; rt_EndSkip
         dc.b 1                   ; rt_Flags : RTF_COLDSTART
         dc.b 1                   ; rt_Version
         dc.b 0                   ; rt_Type : NT_UNKNOWN
         dc.b -40                 ; rt_Pri
         dc.l Nom                 ; rt_Name
         dc.l Ident               ; rt_IdString
         dc.l Init                ; rt_Init

; ---- Appelé par exec : a6 = ExecBase ----------------------------------
Init:    movem.l d2-d7/a2-a6,-(sp)
         move.l  a6,a4                ; a4 = ExecBase
         lea     NomGfx(pc),a1
         moveq   #0,d0
         jsr     -552(a6)             ; OpenLibrary("graphics.library", 0)
         move.l  d0,a3                ; a3 = GfxBase
         tst.l   d0
         beq     .fin
         move.l  #TAILLE,d0
         move.l  #$10002,d1           ; MEMF_CHIP | MEMF_CLEAR
         jsr     -198(a6)             ; AllocMem
         move.l  d0,a5                ; a5 = mémoire de travail
         tst.l   d0
         beq     .ferme
         move.l  a3,a6                ; a6 = GfxBase
; Image de 320 × 256 en 2 plans (4 couleurs), et son RastPort
         lea     BM(a5),a0
         moveq   #2,d0
         move.l  #LARGEUR,d1
         move.l  #HAUTEUR,d2
         jsr     -390(a6)             ; InitBitMap
         move.l  a5,BM+8(a5)          ; plan 0
         lea     PLAN(a5),a0
         move.l  a0,BM+12(a5)         ; plan 1
         lea     RP(a5),a1
         jsr     -198(a6)             ; InitRastPort
         lea     BM(a5),a0
         move.l  a0,RP+4(a5)          ; rp_BitMap
         lea     RP(a5),a1
         move.l  $9A(a3),a0           ; gb_DefaultFont (topaz 8)
         jsr     -66(a6)              ; SetFont
; Cadre (couleur 1) ; l'intérieur (couleur 0) laisse voir le dégradé
         moveq   #1,d0
         moveq   #16,d4
         move.l  #303,d6
         bsr     Rect
         moveq   #0,d0
         moveq   #20,d4
         move.l  #299,d6
         bsr     Rect
; Textes : couleur, ordonnée, chaîne (liste terminée par une couleur 0)
         lea     Textes(pc),a2
.txt:    moveq   #0,d4
         move.b  (a2)+,d4             ; couleur
         beq.s   .copper
         moveq   #0,d5
         move.b  (a2)+,d5             ; ordonnée
         bsr     Ligne
         lea     30(a2),a2            ; ligne suivante (fiches de 32 octets)
         bra.s   .txt
; Liste Copper : modèle copié de la ROM, pointeurs des plans, dégradé
.copper: lea     ModeleCop(pc),a0
         lea     COP(a5),a1
         moveq   #(FinModele-ModeleCop)/4-1,d0
.copie:  move.l  (a0)+,(a1)+
         dbra    d0,.copie
         move.l  a5,d0
         moveq   #$E0/2,d2            ; BPL1PTH, puis BPL2PTH
         moveq   #1,d3
.plans:  move.w  d2,d1
         add.w   d1,d1
         move.w  d1,(a1)+
         swap    d0
         move.w  d0,(a1)+
         addq.w  #2,d1
         move.w  d1,(a1)+
         swap    d0
         move.w  d0,(a1)+
         add.l   #PLAN,d0
         addq.w  #2,d2
         dbra    d3,.plans
         move.l  #$2C01FFFE,d1        ; attendre la ligne $2C
         moveq   #0,d2
.deg:    move.l  d1,(a1)+
         move.w  #$0180,(a1)+         ; COLOR00
         move.w  d2,d0
         lsr.w   #2,d0                ; bleu : 0 à 12
         move.w  d2,d3
         lsr.w   #3,d3
         lsl.w   #8,d3                ; rouge : 0 à 6
         or.w    d3,d0
         move.w  d0,(a1)+
         add.l   #$04000000,d1        ; quatre lignes plus bas
         addq.w  #1,d2
         cmp.w   #50,d2
         bne.s   .deg
         moveq   #-2,d0
         move.l  d0,(a1)                ; $FFFFFFFE : fin de la liste
; Affichage : notre liste Copper pendant DUREE images (bouton gauche : passer)
         lea     $DFF000,a0
         bsr     Trame
         lea     COP(a5),a1
         move.l  a1,$80(a0)           ; COP1LC
         move.w  d0,$88(a0)           ; COPJMP1
         move.w  #$8380,$96(a0)       ; DMA : maître, plans de bits, Copper
         move.w  #DUREE-1,d7
.att:    bsr     Trame
         btst    #6,$BFE001           ; bouton gauche de la souris
         beq.s   .rend
         dbra    d7,.att
; On rend l'écran à graphics.library et la mémoire à exec
.rend:   bsr     Trame
         move.l  $26(a3),$80(a0)      ; gb_copinit
         move.w  d0,$88(a0)
         move.l  a5,a1
         move.l  #TAILLE,d0
         move.l  a4,a6
         jsr     -210(a6)             ; FreeMem
.ferme:  move.l  a3,a1
         move.l  a4,a6
         jsr     -414(a6)             ; CloseLibrary
.fin:    movem.l (sp)+,d2-d7/a2-a6
         moveq   #0,d0
         rts

; Rectangle plein (d0 = couleur) de (d4,d4) à (d6, d6-64)
Rect:    lea     RP(a5),a1
         jsr     -342(a6)             ; SetAPen
         lea     RP(a5),a1
         move.l  d4,d0
         move.l  d4,d1
         move.l  d6,d2
         move.l  d6,d3
         sub.w   #64,d3
         jmp     -306(a6)             ; RectFill

; Ligne de texte centrée : a2 = texte, d4 = couleur, d5 = ordonnée
Ligne:   lea     RP(a5),a1
         move.l  d4,d0
         jsr     -342(a6)             ; SetAPen
         move.l  a2,a0
         moveq   #-1,d3
.long:   addq.l  #1,d3
         tst.b   (a0)+
         bne.s   .long
         move.l  #LARGEUR,d0          ; x = (320 - 8 × longueur) / 2
         move.l  d3,d1
         lsl.l   #3,d1
         sub.l   d1,d0
         lsr.l   #1,d0
         move.l  d5,d1
         lea     RP(a5),a1
         jsr     -240(a6)             ; Move
         lea     RP(a5),a1
         move.l  a2,a0
         move.l  d3,d0
         jmp     -60(a6)              ; Text

; Attendre le début d'une image (ligne 303) ; a0 = $DFF000
Trame:   move.l  4(a0),d0
         and.l   #$1FF00,d0
         cmp.l   #303<<8,d0
         bne.s   Trame
.apres:  move.l  4(a0),d0
         and.l   #$1FF00,d0
         cmp.l   #303<<8,d0
         beq.s   .apres
         rts

ModeleCop:
         dc.w $01FC,0                 ; FMODE (AGA)
         dc.w $008E,$2C81             ; DIWSTRT
         dc.w $0090,$2CC1             ; DIWSTOP
         dc.w $0092,$0038             ; DDFSTRT
         dc.w $0094,$00D0             ; DDFSTOP
         dc.w $0100,$2200             ; BPLCON0 : 2 plans, couleur
         dc.w $0102,0,$0104,0         ; BPLCON1, BPLCON2
         dc.w $0108,0,$010A,0         ; modulos
; ---- COULEURS : $0RVB ----
         dc.w $0182,$0F80             ; 1 : cadre (orange)
         dc.w $0184,$0FFF             ; 2 : texte (blanc)
         dc.w $0186,$05AF             ; 3 : titre (bleu Amiga)
FinModele:

; ---- TEXTES : fiches de 32 octets : couleur (1 à 3), ordonnée, texte
; (30 caractères au plus, complétés par des zéros) ; couleur 0 = fin.
; L'Atelier Kickstart sait les remplacer avant d'ajouter le module.
Textes:  dc.b 3,70,'AMIGA 1200'
         dcb.b 30-10,0
         dc.b 2,100,'Kickstart 3.2 bis'
         dcb.b 30-17,0
         dc.b 2,150,'Demarrage...'
         dcb.b 30-12,0
         dc.b 1,200,'Bouton gauche : passer'
         dcb.b 30-22,0
         dc.b 0

NomGfx:  dc.b 'graphics.library',0
Nom:     dc.b 'ecran.demarrage',0
Ident:   dc.b 'ecran.demarrage 1.0 (21.12.2026)',13,10,0
         even
Fin:
