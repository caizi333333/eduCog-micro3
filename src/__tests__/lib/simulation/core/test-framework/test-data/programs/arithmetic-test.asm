; 8051 Arithmetic Operations Test Program
; Tests: All arithmetic instructions, flag handling, overflow conditions
; Expected behavior: Systematic testing of arithmetic operations

        ORG     0000H
        LJMP    START

        ORG     0030H
START:
        ; Test ADD instruction
        MOV     A, #50H         ; Load test value
        ADD     A, #30H         ; A = 50H + 30H = 80H
        MOV     R0, A           ; Store result
        
        ; Test ADD with carry
        MOV     A, #0FFH        ; Load maximum value
        ADD     A, #01H         ; Should generate carry
        MOV     R1, A           ; Store result (should be 00H)
        
        ; Test ADDC instruction
        MOV     A, #50H         ; Load test value
        SETB    C               ; Set carry flag
        ADDC    A, #30H         ; A = 50H + 30H + 1 = 81H
        MOV     R2, A           ; Store result
        
        ; Test SUBB instruction
        MOV     A, #80H         ; Load test value
        CLR     C               ; Clear carry
        SUBB    A, #30H         ; A = 80H - 30H = 50H
        MOV     R3, A           ; Store result
        
        ; Test SUBB with borrow
        MOV     A, #30H         ; Load smaller value
        CLR     C               ; Clear carry
        SUBB    A, #50H         ; A = 30H - 50H, should borrow
        MOV     R4, A           ; Store result
        
        ; Test INC instruction
        MOV     A, #0FEH        ; Load test value
        INC     A               ; A = FFH
        INC     A               ; A = 00H (overflow)
        MOV     R5, A           ; Store result
        
        ; Test DEC instruction
        MOV     A, #01H         ; Load test value
        DEC     A               ; A = 00H
        DEC     A               ; A = FFH (underflow)
        MOV     R6, A           ; Store result
        
        ; Test MUL instruction
        MOV     A, #12H         ; Load multiplicand
        MOV     B, #0AH         ; Load multiplier
        MUL     AB              ; A*B = 12H*0AH = B4H (180 decimal)
        MOV     R7, A           ; Store low byte (B4H)
        MOV     30H, B          ; Store high byte (00H)
        
        ; Test MUL with overflow (result > 255)
        MOV     A, #20H         ; Load multiplicand (32 decimal)
        MOV     B, #10H         ; Load multiplier (16 decimal)
        MUL     AB              ; A*B = 32*16 = 512 decimal = 200H
        MOV     31H, A          ; Store low byte (00H)
        MOV     32H, B          ; Store high byte (02H)
        
        ; Test DIV instruction
        MOV     A, #64H         ; Load dividend (100 decimal)
        MOV     B, #0AH         ; Load divisor (10 decimal)
        DIV     AB              ; A/B = 100/10 = 10 remainder 0
        MOV     33H, A          ; Store quotient (0AH)
        MOV     34H, B          ; Store remainder (00H)
        
        ; Test DIV with remainder
        MOV     A, #17H         ; Load dividend (23 decimal)
        MOV     B, #05H         ; Load divisor (5 decimal)
        DIV     AB              ; A/B = 23/5 = 4 remainder 3
        MOV     35H, A          ; Store quotient (04H)
        MOV     36H, B          ; Store remainder (03H)
        
        ; Test DIV by zero (undefined behavior)
        MOV     A, #50H         ; Load dividend
        MOV     B, #00H         ; Load zero divisor
        DIV     AB              ; Should set OV flag
        MOV     37H, A          ; Store result
        MOV     38H, B          ; Store remainder
        
        ; Test DA (Decimal Adjust) instruction
        MOV     A, #09H         ; Load BCD value
        ADD     A, #08H         ; Add BCD value (09 + 08 = 17 decimal)
        DA      A               ; Adjust to BCD (should be 17H)
        MOV     39H, A          ; Store adjusted result
        
        ; Infinite loop to end program
        SJMP    $
        
        END