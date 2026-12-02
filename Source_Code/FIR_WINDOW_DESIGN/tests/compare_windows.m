
clc;
clear;
close all;

% Thong so
N = 51;
beta = 8.6;

% Tao 5 cua so
w1 = rectangular_window(N);
w2 = hamming_window(N);
w3 = hann_window(N);
w4 = blackman_window(N);
w5 = kaiser_window(N,beta);

% Truc thoi gian
n = 0:N-1;

% Ve 5 cua so
figure('Name','FIR Window Comparison');

subplot(3,2,1);
stem(n,w1,'filled');
title('Rectangular Window');
xlabel('n');
ylabel('w[n]');
grid on;

subplot(3,2,2);
stem(n,w2,'filled');
title('Hamming Window');
xlabel('n');
ylabel('w[n]');
grid on;

subplot(3,2,3);
stem(n,w3,'filled');
title('Hann Window');
xlabel('n');
ylabel('w[n]');
grid on;

subplot(3,2,4);
stem(n,w4,'filled');
title('Blackman Window');
xlabel('n');
ylabel('w[n]');
grid on;

subplot(3,2,5);
stem(n,w5,'filled');
title(['Kaiser Window, beta = ',num2str(beta)]);
xlabel('n');
ylabel('w[n]');
grid on;

sgtitle('Comparison of Five Window Functions');

% Ve chung tren mot do thi
figure('Name','All Windows');

plot(n,w1,'LineWidth',1.5);
hold on;

plot(n,w2,'LineWidth',1.5);
plot(n,w3,'LineWidth',1.5);
plot(n,w4,'LineWidth',1.5);
plot(n,w5,'LineWidth',1.5);

title('Five Window Functions');
xlabel('Sample Index n');
ylabel('Amplitude');

legend('Rectangular','Hamming','Hann', ...
       'Blackman','Kaiser');

grid on;
hold off;
