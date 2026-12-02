
#include <stdio.h>
#include "fir_lpf_hamming_N51.h"

int main(void)
{
    printf("FIR Filter Export Test\n");

    printf("Number of coefficients: %d\n",
           FIR_NUM_TAPS);

    printf("Sampling frequency: %.0f Hz\n",
           FIR_SAMPLE_RATE_HZ);

    printf("First coefficient: %.12f\n",
           fir_coeffs[0]);

    printf("Center coefficient: %.12f\n",
           fir_coeffs[FIR_NUM_TAPS / 2]);

    printf("Last coefficient: %.12f\n",
           fir_coeffs[FIR_NUM_TAPS - 1]);

    return 0;
}
