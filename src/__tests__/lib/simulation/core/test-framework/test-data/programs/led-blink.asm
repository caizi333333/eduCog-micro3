; 8051 LED Blink Program - Comprehensive Test Program
; Tests: I/O operations, delays, loops, subroutine calls
; Expected behavior: Alternates P1 between 0xFF and 0x00 with delays

        ORG     0000H
        LJMP    START

        ORG     0030H
START:
        MOV     A, #0FFH        ; Load pattern 0xFF
        MOV     P1, A           ; Output to Port 1 (LEDs on)
        ACALL   DELAY           ; Call delay routine
        
        MOV     A, #00H         ; Load pattern 0x00
        MOV     P1, A           ; Output to Port 1 (LEDs off)  
        ACALL   DELAY           ; Call delay routine
        
        SJMP    START           ; Repeat forever

; Delay routine - nested loops for timing
DELAY:
        MOV     R0, #100        ; Outer loop counter
OUTER_LOOP:
        MOV     R1, #200        ; Inner loop counter
INNER_LOOP:
        NOP                     ; Small delay
        DJNZ    R1, INNER_LOOP  ; Decrement and jump if not zero
        DJNZ    R0, OUTER_LOOP  ; Decrement and jump if not zero
        RET                     ; Return from subroutine

        END